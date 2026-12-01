import { defineHandler } from "hamur/server";

export const getApiExportCsv = defineHandler({
  route: "/api/export.csv",
  method: "GET",
  raw: true,
  handler() {
    return new Response("id,name\n1,Ada\n", { headers: { "content-type": "text/csv; charset=utf-8" } });
  },
});
