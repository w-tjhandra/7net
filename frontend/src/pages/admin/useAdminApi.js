import { useCallback } from "react";
import axios from "axios";
import { useAuth } from "@clerk/react";
import { API } from "@/lib/api";

export function useAdminApi() {
  const { getToken } = useAuth();
  return useCallback(async (method, url, data, config = {}) => {
    const token = await getToken();
    const r = await axios({ method, url: `${API}/admin${url}`, data, headers: { Authorization: `Bearer ${token}` }, ...config });
    return r.data;
  }, [getToken]);
}

export const fmtDate = (d) => (d ? new Date(d).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "-");
