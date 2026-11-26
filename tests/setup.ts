import { vi } from "vitest";

const memoryStorage: Record<string, unknown> = {};

vi.mock("webextension-polyfill", () => {
  return {
    default: {
      storage: {
        local: {
          get: vi.fn(async (key: string) => ({ [key]: memoryStorage[key] })),
          set: vi.fn(async (obj: Record<string, unknown>) => {
            Object.assign(memoryStorage, obj);
          }),
        },
      },
      runtime: {
        id: "test-extension-id",
        sendMessage: vi.fn(),
        onMessage: {
          addListener: vi.fn(),
        },
      },
    },
  };
});
