import { useEffect, useState } from "react";
import { PREFIX, STORES } from "./logic";

const memory = new Map(); // used when the browser blocks localStorage
const RESET = "st-demo-reset";

function read(name) {
  const { seed, valid } = STORES[name];
  try {
    const data = JSON.parse(memory.get(name) ?? localStorage.getItem(PREFIX + name));
    if (valid(data)) return data;
  } catch {
    /* blocked storage or corrupt data */
  }
  return seed(new Date());
}

function write(name, data) {
  try {
    localStorage.setItem(PREFIX + name, JSON.stringify(data));
    memory.delete(name);
  } catch {
    memory.set(name, JSON.stringify(data));
  }
}

// [data, update]. `update` starts from what is stored now, so another tab's change is not lost.
export default function useDemo(name) {
  const [data, setData] = useState(() => read(name));
  useEffect(() => {
    const reload = (event) => {
      if (event.type === RESET || !event.key || event.key === PREFIX + name) setData(read(name));
    };
    window.addEventListener("storage", reload);
    window.addEventListener(RESET, reload);
    return () => {
      window.removeEventListener("storage", reload);
      window.removeEventListener(RESET, reload);
    };
  }, [name]);
  const update = (change) => {
    const next = change(read(name));
    write(name, next);
    setData(next);
  };
  return [data, update];
}

// Deletes the demo's keys and nothing else.
export function resetDemo() {
  memory.clear();
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    /* blocked storage: the memory copy is already gone */
  }
  window.dispatchEvent(new Event(RESET));
}
