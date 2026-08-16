/**
 * dsh-nailong-fly server half: intentionally minimal. All behavior lives in
 * the client bundle (the dock strip + the 奶龙快飞 game). This module exists
 * so the loader row mounted by cordis.patch.yml has a valid plugin to apply
 * and the client-modules scan can read the package's `dsh.client`
 * declaration and serve /plugins/dsh-nailong-fly/client.js.
 */
export const name = 'dsh-nailong-fly'

/** No server services required. */
export const inject = []

/**
 * No-op apply: the web shell only needs this plugin's client bundle.
 * @param ctx - host cordis context (unused on the server side).
 */
export function apply(ctx) {
  // Nothing to wire on the host: the strip and game are pure client UI.
  void ctx
}
