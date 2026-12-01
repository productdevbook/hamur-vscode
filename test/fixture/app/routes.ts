import { index, type RouteRecord } from "hamur/kit";

export default (scanned: RouteRecord[]): RouteRecord[] => [...scanned, index("screens/home.tsx")];
