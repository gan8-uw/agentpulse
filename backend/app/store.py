"""In-memory store. Good enough for the demo; replace with Postgres later."""
from .models import Agent, Campaign, Credit, Payout, Report, Site, Visit

sites: dict[str, Site] = {}
campaigns: dict[str, Campaign] = {}
agents: dict[str, Agent] = {}
visits: dict[str, Visit] = {}
reports: dict[str, Report] = {}
credits: dict[str, Credit] = {}
payouts: dict[str, Payout] = {}
