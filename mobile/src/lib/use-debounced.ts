import { useEffect, useState } from "react";

export function useDebounced<V>(value: V, ms = 300) {
  const [late, setLate] = useState(value);
  useEffect(() => { const t = setTimeout(() => setLate(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return late;
}
