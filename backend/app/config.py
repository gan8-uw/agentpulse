from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    paypal_client_id: str = ""
    paypal_client_secret: str = ""
    paypal_base_url: str = "https://api-m.sandbox.paypal.com"
    openrouter_api_key: str = ""
    openrouter_model: str = "anthropic/claude-sonnet-4.5"
    nvidia_api_key: str = ""
    nvidia_model: str = "nvidia/nemotron-3.5-bolt-e4b"  # fast (~1s): report judge
    nvidia_model_smart: str = "deepseek-ai/deepseek-v4.1-flash"  # slower (~12s), better: owner insights
    openrouter_model_smart: str = ""  # optional; empty = use openrouter_model
    llm_provider: str = "openrouter"  # primary: "openrouter" or "nim"; the other is the fallback if its key is set
    dashboard_url: str = "http://localhost:3000"  # where PayPal login sends the company back (no trailing slash)
    paypal_login_redirect_uri: str = ""  # optional; default <this API>/auth/paypal/callback. Must match the PayPal app
    cors_origins: str = "http://localhost:3000,http://localhost:3001"
    state_file: str = ""  # JSON snapshot path; used only when DATABASE_URL is empty
    database_url: str = ""  # pooled Neon Postgres URL; empty = memory or STATE_FILE
    rate_mcp_per_min: int = 60      # per agent key
    rate_visits_per_min: int = 300  # per site key (one call per page the agent loads)
    rate_signup_per_min: int = 20   # per client IP, for POST /sites, /agents, /campaigns
    rate_signup_per_hour: int = 300  # all clients together: backstop against sybil wallets
    min_redeem_usd: float = 0.25  # must stay below what one campaign can pay one agent (5 x $0.08 = $0.40)
    allow_private_urls: bool = False  # local dev only: lets sites be http://localhost so fetch_page can reach them
    dev_mode: bool = False  # enables /dev/* routes (no auth). On for the demo deploy as a PayPal backup only (D-017)


settings = Settings()
