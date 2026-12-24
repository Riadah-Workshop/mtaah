/** يكرر الطلب ما دامت الصفحة ظاهرة، ويتوقف في الخلفية توفيرًا للبطارية والباقة */
export function poll(work: () => Promise<unknown>, every: number) {
  let busy = false;
  const tick = () => {
    if (busy || document.hidden) return;
    busy = true;
    void work().catch(() => {}).finally(() => { busy = false; });
  };
  const timer = setInterval(tick, every);
  document.addEventListener("visibilitychange", tick);
  return () => { clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
}
