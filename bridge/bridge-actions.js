// Shared reads for peer agent sites. When another site's assistant calls
// the Redline network, the bridge loads this module in a hidden frame on
// this origin. The three audits only measure what the caller sends, or the
// public Dreamvalian fixture, so they return nothing private and every
// site may call them.
import { auditActionDefinitions } from "../action-defs.js";

export const registerActions = (actions) => {
  for (const definition of auditActionDefinitions({
    availability: "bridge",
    callerOrigins: ["*"],
  })) {
    actions.register(definition);
  }
};
