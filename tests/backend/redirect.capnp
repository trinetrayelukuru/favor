using Workerd = import "/workerd/workerd.capnp";
const config :Workerd.Config = (services = [(name = "check", worker = (
 compatibilityDate = "2025-09-01",
 modules = [(name="main", esModule = embed "redirect.mjs"), (name="auth.mjs", esModule = embed "../../backend/auth.mjs")]
))]);
