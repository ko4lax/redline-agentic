// Page actions. agent-manifest.json loads this module through
// "actions.module". Names in "actions.agentTools" become website_<name>
// tools for the agents that list them.
import { auditActionDefinitions } from "./action-defs.js";

export const registerActions = (actions) => {
  for (const definition of auditActionDefinitions()) {
    actions.register(definition);
  }
};
