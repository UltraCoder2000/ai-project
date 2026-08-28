# ai-project
An AI project repository

## Cloudflare KV setup

The Worker uses the `CONQUEXT_KV` binding to persist repositories, context items, and guardrails. Create the namespace from the project directory:

```powershell
npx wrangler login
npx wrangler kv namespace create CONQUEXT_KV
```

Copy the returned namespace ID into `wrangler.toml`:

```toml
[[kv_namespaces]]
binding = "CONQUEXT_KV"
id = "PASTE_NAMESPACE_ID_HERE"
```

Then deploy:

```powershell
npx wrangler deploy
```

The Worker falls back to in-memory data until this binding is configured. KV values are shared by Worker instances and survive redeployments.
