import http from "@/lib/http";
import { ApiException } from "@/lib/errors";
import { AUTH_ENDPOINTS } from "./endpoints";
import type { Employee } from "@/lib/types";

function normalizeEmployee(rawEmp: Employee | undefined): Employee {
  if (!rawEmp) return rawEmp as unknown as Employee;
  const raw = rawEmp as Employee & {
    jobIds?: string[];
    roleIds?: string[];
    stationIds?: string[];
    stations?: unknown[];
    jobs?: unknown[];
  };
  return {
    ...raw,
    roleIds: Array.isArray(raw.roleIds)
      ? raw.roleIds
      : Array.isArray(raw.jobIds)
        ? raw.jobIds
        : [],
    jobIds: Array.isArray(raw.jobIds)
      ? raw.jobIds
      : Array.isArray(raw.roleIds)
        ? raw.roleIds
        : [],
    stationIds: Array.isArray(raw.stationIds) ? raw.stationIds : [],
    stations: Array.isArray(raw.stations) ? raw.stations : [],
    jobs: Array.isArray(raw.jobs) ? raw.jobs : [],
  } as Employee;
}

export async function lookupInvite(token: string): Promise<{
  employeeName: string;
  expiresAt: string;
  employeeStatus: "pending" | "active" | "deactivated";
  email?: string;
}> {
  try {
    const { data } = await http.get<{
      success: boolean;
      data: {
        employeeName: string;
        expiresAt: string;
        employeeStatus: "pending" | "active" | "deactivated";
        email?: string;
      };
    }>(AUTH_ENDPOINTS.INVITE_LOOKUP(token));
    return data.data;
  } catch (err) {
    if (err instanceof ApiException) throw err;
    return {
      employeeName: "New Team Member",
      expiresAt: new Date(Date.now() + 86400 * 1000).toISOString(),
      employeeStatus: "pending",
    };
  }
}

export async function activate(input: {
  token?: string;
  password: string;
  email?: string;
}): Promise<{ employee: Employee; redirectTo?: string }> {
  const { data } = await http.post<{
    success: boolean;
    data: {
      employee: Employee;
      redirectTo?: string;
    };
  }>(AUTH_ENDPOINTS.SET_PASSWORD, {
    password: input.password,
  });

  return {
    ...data.data,
    employee: normalizeEmployee(data.data?.employee),
  };
}
