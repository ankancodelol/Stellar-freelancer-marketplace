#![no_std]

use soroban_sdk::{contract, contracterror, contractimpl, contracttype, panic_with_error, Address, Env, String, Symbol, Vec};

#[contracttype]
#[derive(Clone)]
pub struct Gig {
    pub client: Address,
    pub freelancer: Address,
    pub title: String,
    pub description: String,
    pub budget: String,
    pub status: Symbol,
    pub created_at: u64,
    pub updated_at: u64,
}

#[contracttype]
#[derive(Clone)]
pub enum GigDataKey { IdList, Item(Symbol) }

#[contracterror]
#[derive(Copy, Clone, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum GigError { InvalidTitle = 1, InvalidTimestamp = 2, NotFound = 3, Unauthorized = 4, AlreadyExists = 5, InvalidState = 6 }

#[contract]
pub struct FreelancerMarketplace;

#[contractimpl]
impl FreelancerMarketplace {
    fn ids_key() -> GigDataKey { GigDataKey::IdList }
    fn item_key(id: &Symbol) -> GigDataKey { GigDataKey::Item(id.clone()) }
    fn load_ids(env: &Env) -> Vec<Symbol> { env.storage().instance().get(&Self::ids_key()).unwrap_or(Vec::new(env)) }
    fn save_ids(env: &Env, ids: &Vec<Symbol>) { env.storage().instance().set(&Self::ids_key(), ids); }
    fn has_id(ids: &Vec<Symbol>, id: &Symbol) -> bool { for current in ids.iter() { if current == id.clone() { return true; } } false }

    pub fn create_gig(
        env: Env,
        id: Symbol,
        client: Address,
        title: String,
        description: String,
        budget: String,
        created_at: u64,
    ) {
        client.require_auth();
        if title.len() == 0 { panic_with_error!(&env, GigError::InvalidTitle); }
        if created_at == 0 { panic_with_error!(&env, GigError::InvalidTimestamp); }
        
        let key = Self::item_key(&id);
        if env.storage().instance().has(&key) { panic_with_error!(&env, GigError::AlreadyExists); }

        let item = Gig {
            client: client.clone(),
            freelancer: client, // initialized as client, changed when accepted
            title,
            description,
            budget,
            status: Symbol::new(&env, "open"),
            created_at,
            updated_at: created_at,
        };

        env.storage().instance().set(&key, &item);
        let mut ids = Self::load_ids(&env);
        if !Self::has_id(&ids, &id) { ids.push_back(id); Self::save_ids(&env, &ids); }
    }

    pub fn accept_gig(env: Env, id: Symbol, freelancer: Address) {
        freelancer.require_auth();
        let key = Self::item_key(&id);
        if let Some(mut gig) = env.storage().instance().get::<_, Gig>(&key) {
            if gig.status != Symbol::new(&env, "open") { panic_with_error!(&env, GigError::InvalidState); }
            gig.freelancer = freelancer.clone();
            gig.status = Symbol::new(&env, "active");
            gig.updated_at = env.ledger().timestamp();
            env.storage().instance().set(&key, &gig);
        } else { panic_with_error!(&env, GigError::NotFound); }
    }

    pub fn submit_work(env: Env, id: Symbol, freelancer: Address) {
        freelancer.require_auth();
        let key = Self::item_key(&id);
        if let Some(mut gig) = env.storage().instance().get::<_, Gig>(&key) {
            if gig.freelancer != freelancer { panic_with_error!(&env, GigError::Unauthorized); }
            if gig.status != Symbol::new(&env, "active") { panic_with_error!(&env, GigError::InvalidState); }
            gig.status = Symbol::new(&env, "review");
            gig.updated_at = env.ledger().timestamp();
            env.storage().instance().set(&key, &gig);
        } else { panic_with_error!(&env, GigError::NotFound); }
    }

    pub fn approve_work(env: Env, id: Symbol, client: Address) {
        client.require_auth();
        let key = Self::item_key(&id);
        if let Some(mut gig) = env.storage().instance().get::<_, Gig>(&key) {
            if gig.client != client { panic_with_error!(&env, GigError::Unauthorized); }
            if gig.status != Symbol::new(&env, "review") { panic_with_error!(&env, GigError::InvalidState); }
            gig.status = Symbol::new(&env, "closed");
            gig.updated_at = env.ledger().timestamp();
            env.storage().instance().set(&key, &gig);
        } else { panic_with_error!(&env, GigError::NotFound); }
    }

    pub fn get_gig(env: Env, id: Symbol) -> Option<Gig> { env.storage().instance().get(&Self::item_key(&id)) }
    pub fn list_gigs(env: Env) -> Vec<Symbol> { Self::load_ids(&env) }
}
