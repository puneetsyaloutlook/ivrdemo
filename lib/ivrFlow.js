// IVR flow definition for ABC Insurance
// Each node has: id, prompt, options (key -> nodeId), and optional terminal flag

export const IVR_FLOW = {
  main: {
    id: 'main',
    prompt: "Thanks for calling ABC Insurance. For motor insurance, press 1. For home insurance, press 2. To speak with a specialist, press 0.",
    options: {
      '1': 'motor',
      '2': 'home',
      '0': 'specialist_hold',
    }
  },

  // ── Motor ──────────────────────────────────────────────────────────────────
  motor: {
    id: 'motor',
    prompt: "You've reached motor insurance. To lodge a claim, press 1. To make a payment, press 2. To update your policy details, press 3. To go back, press 9.",
    options: {
      '1': 'motor_claim',
      '2': 'motor_payment',
      '3': 'motor_update',
      '0': 'specialist_hold',
      '9': 'main',
    }
  },

  motor_claim: {
    id: 'motor_claim',
    prompt: "To report a new incident, press 1. To follow up on an existing claim, press 2. To go back, press 9.",
    options: {
      '1': 'motor_claim_new',
      '2': 'motor_claim_followup',
      '0': 'specialist_hold',
      '9': 'motor',
    }
  },

  motor_claim_new: {
    id: 'motor_claim_new',
    prompt: "We're connecting you to a specialist now. Your estimated wait time is 3 minutes. Please hold.",
    terminal: true,
  },

  motor_claim_followup: {
    id: 'motor_claim_followup',
    prompt: "We're connecting you to our virtual agent, who can pull up your claim and give you a status update. Please hold.",
    terminal: true,
  },

  motor_payment: {
    id: 'motor_payment',
    prompt: "To pay your excess, press 1. To pay an outstanding premium, press 2. To go back, press 9.",
    options: {
      '1': 'motor_payment_excess',
      '2': 'motor_payment_premium',
      '0': 'specialist_hold',
      '9': 'motor',
    }
  },

  motor_payment_excess: {
    id: 'motor_payment_excess',
    prompt: "We're connecting you to our virtual agent to process your payment. Please hold.",
    terminal: true,
  },

  motor_payment_premium: {
    id: 'motor_payment_premium',
    prompt: "We're connecting you to our virtual agent to process your payment. Please hold.",
    terminal: true,
  },

  motor_update: {
    id: 'motor_update',
    prompt: "To update your vehicle details, press 1. To update your contact details, press 2. To go back, press 9.",
    options: {
      '1': 'motor_update_vehicle',
      '2': 'motor_update_contact',
      '0': 'specialist_hold',
      '9': 'motor',
    }
  },

  motor_update_vehicle: {
    id: 'motor_update_vehicle',
    prompt: "We're connecting you to a specialist now. Your estimated wait time is 3 minutes. Please hold.",
    terminal: true,
  },

  motor_update_contact: {
    id: 'motor_update_contact',
    prompt: "We're connecting you to our virtual agent to update your details. Please hold.",
    terminal: true,
  },

  // ── Home ───────────────────────────────────────────────────────────────────
  home: {
    id: 'home',
    prompt: "You've reached home insurance. To lodge a claim, press 1. To make a payment, press 2. To update your policy details, press 3. To go back, press 9.",
    options: {
      '1': 'home_claim',
      '2': 'home_payment',
      '3': 'home_update',
      '0': 'specialist_hold',
      '9': 'main',
    }
  },

  home_claim: {
    id: 'home_claim',
    prompt: "To report storm or flood damage, press 1. To report a break-in or theft, press 2. To follow up on an existing claim, press 3. To go back, press 9.",
    options: {
      '1': 'home_claim_storm',
      '2': 'home_claim_breakin',
      '3': 'home_claim_followup',
      '0': 'specialist_hold',
      '9': 'home',
    }
  },

  home_claim_storm: {
    id: 'home_claim_storm',
    prompt: "We're connecting you to a specialist now. Your estimated wait time is 3 minutes. Please hold.",
    terminal: true,
  },

  home_claim_breakin: {
    id: 'home_claim_breakin',
    prompt: "We're connecting you to a specialist now. Your estimated wait time is 3 minutes. Please hold.",
    terminal: true,
  },

  home_claim_followup: {
    id: 'home_claim_followup',
    prompt: "We're connecting you to our virtual agent, who can pull up your claim and give you a status update. Please hold.",
    terminal: true,
  },

  home_payment: {
    id: 'home_payment',
    prompt: "To pay your excess, press 1. To pay an outstanding premium, press 2. To go back, press 9.",
    options: {
      '1': 'home_payment_excess',
      '2': 'home_payment_premium',
      '0': 'specialist_hold',
      '9': 'home',
    }
  },

  home_payment_excess: {
    id: 'home_payment_excess',
    prompt: "We're connecting you to our virtual agent to process your payment. Please hold.",
    terminal: true,
  },

  home_payment_premium: {
    id: 'home_payment_premium',
    prompt: "We're connecting you to our virtual agent to process your payment. Please hold.",
    terminal: true,
  },

  home_update: {
    id: 'home_update',
    prompt: "To update your property details, press 1. To update your contact details, press 2. To go back, press 9.",
    options: {
      '1': 'home_update_property',
      '2': 'home_update_contact',
      '0': 'specialist_hold',
      '9': 'home',
    }
  },

  home_update_property: {
    id: 'home_update_property',
    prompt: "We're connecting you to a specialist now. Your estimated wait time is 3 minutes. Please hold.",
    terminal: true,
  },

  home_update_contact: {
    id: 'home_update_contact',
    prompt: "We're connecting you to our virtual agent to update your details. Please hold.",
    terminal: true,
  },

  // ── Shared terminal ────────────────────────────────────────────────────────
  specialist_hold: {
    id: 'specialist_hold',
    prompt: "We're connecting you to a specialist now. Your estimated wait time is 3 minutes. Please hold.",
    terminal: true,
  },
}
