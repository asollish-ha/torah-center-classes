import { createContext, useContext } from "react";

// Everything the screens share: the feed, saved classes, audio state and the
// navigation/playback actions. Built once in App.jsx.
export const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);
