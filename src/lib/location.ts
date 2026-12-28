/** Try GPS first; indoors it often times out, so fall back to network location. */
export function getPosition(ok: PositionCallback, fail: PositionErrorCallback) {
  navigator.geolocation.getCurrentPosition(
    ok,
    (err) => {
      if (err.code === err.PERMISSION_DENIED) return fail(err);
      navigator.geolocation.getCurrentPosition(ok, fail, { enableHighAccuracy: false, timeout: 20000, maximumAge: 300000 });
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
  );
}
