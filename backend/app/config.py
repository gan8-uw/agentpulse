from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    paypal_client_id: str = ""
    paypal_client_secret: str = ""
    paypal_base_url: str = "https://api-m.sandbox.paypal.com"
    openrouter_api_key: str = ""
    openrouter_model: str = "anthropic/claude-sonnet-4.5"
    nvidia_api_key: str = ""
    nvidia_model: str = "meta/llama-3.3-70b-instruct"
    llm_provider: str = "openrouter"  # primary: "openrouter" or "nim"; the other is the fallback if its key is set
    cors_origins: str = "http://localhost:3000,http://localhost:3001"
    dev_mode: bool = False  # enables /dev/* routes; keep OFF on the demo deploy


settings = Settings()
