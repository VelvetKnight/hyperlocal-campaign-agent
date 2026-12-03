"use client";

import { useEffect, useRef } from "react";
import { useStore } from "./store";
import { cloudEnabled, loadWorkspace, saveWorkspace } from "./supabase";

/** Mirrors the local workspace to Supabase when it's configured. Renders nothing. */
export function CloudSync() {
  const loaded = useRef(false);

  useEffect(() => {
    useStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (!cloudEnabled() || loaded.current) return;
    loaded.current = true;
    loadWorkspace().then(async (ws) => {
      await useStore.persist.rehydrate();
      if (ws && !useStore.getState().restaurant) useStore.getState().replaceAll(ws.restaurant, ws.campaigns);
    });
  }, []);

  useEffect(() => {
    if (!cloudEnabled()) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsub = useStore.subscribe((s, prev) => {
      if (s.restaurant === prev.restaurant && s.campaigns === prev.campaigns) return;
      if (!s.restaurant) return;
      clearTimeout(timer);
      timer = setTimeout(() => saveWorkspace(s.restaurant!, s.campaigns), 800);
    });
    return () => {
      unsub();
      clearTimeout(timer);
    };
  }, []);

  return null;
}
