import { defineHandler } from "hamur/server";
import { createError } from "hamur/app";

export const loadBoom = defineHandler({
  method: "GET",
  handler() {
    throw createError({ status: 418 });
  },
});
