import { homedir } from "os";
import { join } from "path";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "fs";
import {
  AuthenticationRecord,
  deserializeAuthenticationRecord,
  serializeAuthenticationRecord,
} from "@azure/identity";
import { logger } from "./logger.js";

/**
 * Persist the AuthenticationRecord produced by InteractiveBrowserCredential so
 * subsequent processes can perform silent token acquisition from the MSAL
 * cache. The record itself contains no secrets (homeAccountId, tenantId,
 * username, authority) — just identifiers the credential needs to look up the
 * right cache entry. Tokens stay protected by the OS secure store via
 * @azure/identity-cache-persistence.
 */

function authRecordDir(): string {
  return join(homedir(), ".lokka");
}

function authRecordPath(cacheName: string): string {
  const safeName = cacheName.replace(/[^A-Za-z0-9._-]/g, "_");
  return join(authRecordDir(), `auth-record-${safeName}.json`);
}

export function loadAuthenticationRecord(
  cacheName: string,
): AuthenticationRecord | undefined {
  const file = authRecordPath(cacheName);
  if (!existsSync(file)) {
    return undefined;
  }
  try {
    const serialized = readFileSync(file, "utf8");
    const record = deserializeAuthenticationRecord(serialized);
    logger.info(
      `Loaded persisted authentication record for cache slot '${cacheName}' (user: ${record.username})`,
    );
    return record;
  } catch (error) {
    logger.error(
      `Failed to load authentication record from ${file}; will fall back to interactive sign-in`,
      error,
    );
    return undefined;
  }
}

export function saveAuthenticationRecord(
  cacheName: string,
  record: AuthenticationRecord,
): void {
  const dir = authRecordDir();
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
  }
  const file = authRecordPath(cacheName);
  try {
    writeFileSync(file, serializeAuthenticationRecord(record), {
      encoding: "utf8",
      mode: 0o600,
    });
    logger.info(
      `Saved authentication record for cache slot '${cacheName}' (user: ${record.username}) to ${file}`,
    );
  } catch (error) {
    logger.error(
      `Failed to save authentication record to ${file}; silent sign-in on next restart will not work`,
      error,
    );
  }
}
