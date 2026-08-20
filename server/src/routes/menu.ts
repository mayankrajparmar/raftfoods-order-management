import { Router } from "express";
import { MENU_ITEMS } from "../data/menu";

export function menuRouter(): Router {
  const router = Router();

  router.get("/", (_req, res) => {
    res.json({ items: MENU_ITEMS });
  });

  return router;
}
