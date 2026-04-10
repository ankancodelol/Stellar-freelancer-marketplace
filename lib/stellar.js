import {
  isAllowed,
  requestAccess,
  signTransaction,
} from "@stellar/freighter-api";
import {
  Account,
  Address,
  Contract,
  Networks,
  rpc,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";

export const CONTRACT_ID =
  "CDFBZMGAGQ2Y3H5KZ2DZGYV7FCZD56H32K5PRQKFLI73IQHH6PXZ2DG2";
export const DEMO_ADDR =
  "GBHSTATUMX5BC6LF5O32SFADYR3HTSE3AOSPOV7CI4RGGDRX34CIKFYD";
const RPC_URL = "https://soroban-testnet.stellar.org";
const NETWORK_PASSPHRASE = Networks.TESTNET;
const server = new rpc.Server(RPC_URL);

const toSymbol = (value) => xdr.ScVal.scvSymbol(String(value));
const toU64 = (value) => nativeToScVal(BigInt(value || 0), { type: "u64" });
const normalizeGig = (id, gig) => ({
  id: String(id),
  client: gig?.client ? String(gig.client) : "",
  freelancer: gig?.freelancer ? String(gig.freelancer) : "",
  title: gig?.title ? String(gig.title) : "",
  description: gig?.description ? String(gig.description) : "",
  budget: gig?.budget ? String(gig.budget) : "",
  status: gig?.status ? String(gig.status) : "open",
  created_at: gig?.created_at ? String(gig.created_at) : "",
  updated_at: gig?.updated_at ? String(gig.updated_at) : "",
});

const requireConfig = () => {
  if (!CONTRACT_ID) throw new Error("Set CONTRACT_ID in lib.js/stellar.js");
  if (!DEMO_ADDR) throw new Error("Set DEMO_ADDR in lib.js/stellar.js");
};

export const checkConnection = async () => {
  try {
    const allowed = await isAllowed();
    if (!allowed) return null;
    const result = await requestAccess();
    if (!result) return null;
    const address =
      result && typeof result === "object" && result.address
        ? result.address
        : result;
    if (!address || typeof address !== "string") return null;
    return { publicKey: address };
  } catch {
    return null;
  }
};

const waitForTx = async (hash, attempts = 0) => {
  const tx = await server.getTransaction(hash);
  if (tx.status === "SUCCESS") return tx;
  if (tx.status === "FAILED") throw new Error("Transaction failed");
  if (attempts > 30)
    throw new Error("Timed out waiting for transaction confirmation");
  await new Promise((resolve) => setTimeout(resolve, 2000));
  return waitForTx(hash, attempts + 1);
};

const invokeWrite = async (method, args = []) => {
  if (!CONTRACT_ID) throw new Error("Set CONTRACT_ID in lib.js/stellar.js");
  const user = await checkConnection();
  if (!user) throw new Error("Freighter wallet is not connected");
  const account = await server.getAccount(user.publicKey);
  let tx = new TransactionBuilder(account, {
    fee: "10000",
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(new Contract(CONTRACT_ID).call(method, ...args))
    .setTimeout(30)
    .build();
  tx = await server.prepareTransaction(tx);
  const signed = await signTransaction(tx.toXDR(), {
    networkPassphrase: NETWORK_PASSPHRASE,
  });
  if (!signed || signed.error)
    throw new Error(signed?.error || "Transaction signing failed");
  const signedTxXdr = typeof signed === "string" ? signed : signed.signedTxXdr;
  const sent = await server.sendTransaction(
    TransactionBuilder.fromXDR(signedTxXdr, NETWORK_PASSPHRASE),
  );
  if (sent.status === "ERROR")
    throw new Error(sent.errorResultXdr || "Transaction rejected by network");
  return waitForTx(sent.hash);
};

const invokeRead = async (method, args = []) => {
  requireConfig();
  const tx = new TransactionBuilder(new Account(DEMO_ADDR, "0"), {
    fee: "100",
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(new Contract(CONTRACT_ID).call(method, ...args))
    .setTimeout(0)
    .build();
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationSuccess(sim)) return scValToNative(sim.result.retval);
  throw new Error(sim.error || `Read simulation failed: ${method}`);
};

export const createGig = async (
  id,
  client,
  title,
  description,
  budget,
  createdAt,
) => {
  if (!id) throw new Error("Gig ID is required");
  if (!client) throw new Error("Client address is required");
  return invokeWrite("create_gig", [
    toSymbol(id),
    new Address(client).toScVal(),
    nativeToScVal(title || ""),
    nativeToScVal(description || ""),
    nativeToScVal(budget || ""),
    toU64(createdAt),
  ]);
};

export const acceptGig = async (id, freelancer) => {
  if (!id) throw new Error("Gig ID is required");
  if (!freelancer) throw new Error("Freelancer address is required");
  return invokeWrite("accept_gig", [
    toSymbol(id),
    new Address(freelancer).toScVal(),
  ]);
};

export const submitWork = async (id, freelancer) => {
  if (!id) throw new Error("Gig ID is required");
  if (!freelancer) throw new Error("Freelancer address is required");
  return invokeWrite("submit_work", [
    toSymbol(id),
    new Address(freelancer).toScVal(),
  ]);
};

export const approveWork = async (id, client) => {
  if (!id) throw new Error("Gig ID is required");
  if (!client) throw new Error("Client address is required");
  return invokeWrite("approve_work", [
    toSymbol(id),
    new Address(client).toScVal(),
  ]);
};

export const getGig = async (id) => {
  if (!id) throw new Error("Gig ID is required");
  return invokeRead("get_gig", [toSymbol(id)]);
};

export const listGigs = async () => {
  const ids = await invokeRead("list_gigs", []);
  if (!Array.isArray(ids) || ids.length === 0) return [];

  const gigs = await Promise.all(
    ids.map(async (id) => {
      const gig = await getGig(id);
      return normalizeGig(id, gig);
    }),
  );

  return gigs;
};
