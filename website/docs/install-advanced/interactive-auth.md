---
title: 👤 Interactive auth
sidebar_position: 2
slug: /install-advanced/interactive-auth
---

This authentication method opens a browser window and prompts the user to sign into their Microsoft tenant.

By default the user must authenticate each time the client application (Claude, VS Code) is started. Setting `USE_TOKEN_CACHE=true` opts in to persistent caching that dramatically reduces these prompts — see [Persistent token cache](#persistent-token-cache) below.

Interactive auth also allows the client to dynamically request and consent to additional permissions without having to look up the app in the Entra portal and grant permissions.

## Persistent token cache

Set `USE_TOKEN_CACHE=true` alongside `USE_INTERACTIVE=true` to persist the MSAL refresh token in the OS secure store (DPAPI / Credential Manager on Windows, Keychain on macOS, libsecret on Linux). The next server start signs in silently as long as the refresh token is valid (~90 days, sliding).

| Variable | Effect |
|---|---|
| `USE_TOKEN_CACHE=true` | Enable cache persistence. |
| `TOKEN_CACHE_NAME` | Optional cache slot name (default `Lokka`). Useful to keep multiple accounts side by side. |

The cache uses the Microsoft-supported `@azure/identity-cache-persistence` plugin, shipped as an `optionalDependency`. Installation degrades gracefully on platforms where the native bindings are unavailable — the flag becomes a no-op and a warning is logged.

```json
{
  "mcpServers": {
    "Lokka-Microsoft": {
      "command": "npx",
      "args": ["-y", "@merill/lokka"],
      "env": {
        "USE_INTERACTIVE": "true",
        "USE_TOKEN_CACHE": "true"
      }
    }
  }
}
```

This variable only applies to Interactive mode; other modes (`USE_CERTIFICATE`, client credentials, `USE_CLIENT_TOKEN`) ignore it.

## Option 1: Interactive auth with default app

This method is outlined in the quick start [Install Guide](/docs/install)

## Option 2: Interactive auth with custom app

If you wish to use a custom Microsoft Entra app, you can create a new app registration in your Microsoft Entra tenant.

### Create an Entra app for App-Only auth with Lokka 

- Open [Entra admin center](https://entra.microsoft.com) > **Identity** > **Applications** > **App registrations**
  - Tip: [enappreg.cmd.ms](https://enappreg.cmd.ms) is a shortcut to the App registrations page.
- Select **New registration**
- Enter a name for the application (e.g. `Lokka`)
- Leave the **Supported account types** as `Accounts in this organizational directory only (Single tenant)`.
- In the **Redirect URI** section, select `Public client/native (mobile & desktop)` and enter `http://localhost`.
- Select **Register**
- Select **API permissions** > **Add a permission**
  - Select **Microsoft Graph** > **Delegate permissions**
    - Search for each of the permissions and check the box next to each permission you want to allow.
    - Start with at least `User.Read.All` to be able to query users in your tenant (you can add more permissions later).
      - The agent will only be able to perform the actions based on the permissions you grant it.
    - Select **Add permissions**
- Select **Grant admin consent for [your organization]**
- Select **Yes** to confirm

In Claude desktop or VS Code you will need to provide the tenant ID and client ID of the application you just created.

The `USE_INTERACTIVE` needs to be set to `true` when using a custom app for interactive auth.

```json
{
    "Lokka-Microsoft": {
      "command": "npx",
      "args": ["-y", "@merill/lokka"],
      "env": {
        "TENANT_ID": "<tenant-id>",
        "CLIENT_ID": "<client-id>",
        "USE_INTERACTIVE": "true"
      }
    }
  }
```