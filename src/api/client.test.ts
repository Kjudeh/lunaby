describe("src/api/client", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("warns when Supabase env vars are missing", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    process.env["EXPO_PUBLIC_SUPABASE_URL"] = undefined;
    process.env["EXPO_PUBLIC_SUPABASE_ANON_KEY"] = undefined;

    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
      require("./client");
    });

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("Missing env vars"),
    );
    warn.mockRestore();
  });

  it("exports supabase when env vars are present", () => {
    process.env["EXPO_PUBLIC_SUPABASE_URL"] = "https://test.supabase.co";
    process.env["EXPO_PUBLIC_SUPABASE_ANON_KEY"] = "test-anon-key";

    let supabase: unknown;

    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
      const mod = require("./client") as { supabase: unknown };
      supabase = mod.supabase;
    });

    expect(supabase).toBeDefined();
  });
});
