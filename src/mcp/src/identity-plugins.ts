import { useIdentityPlugin } from "@azure/identity";
import { logger } from "./logger.js";

export interface IdentityPluginLoadOptions {
  cache: boolean;
}

export interface IdentityPluginLoadResult {
  cacheLoaded: boolean;
}

let cacheRegistered = false;

function isModuleNotFound(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  return code === "ERR_MODULE_NOT_FOUND" || code === "MODULE_NOT_FOUND";
}

export async function loadIdentityPlugins(
  opts: IdentityPluginLoadOptions
): Promise<IdentityPluginLoadResult> {
  let cacheLoaded = cacheRegistered;

  if (opts.cache && !cacheRegistered) {
    try {
      const mod = await import("@azure/identity-cache-persistence");
      useIdentityPlugin(mod.cachePersistencePlugin);
      cacheRegistered = true;
      cacheLoaded = true;
      logger.info("Token cache persistence plugin registered");
    } catch (error) {
      if (isModuleNotFound(error)) {
        logger.info(
          "WARN: USE_TOKEN_CACHE=true but @azure/identity-cache-persistence is not installed (optionalDependency failed). Falling back to in-memory cache."
        );
      } else {
        logger.error("Failed to load @azure/identity-cache-persistence", error);
      }
    }
  }

  return { cacheLoaded };
}
