import type { FormController } from "../controller/controller.js";

// A form with a control for each method of the wiring, and every piece of the package. What it
// starts with is what a submission has to hold, whichever way the values travel.

export interface Booking {
  id: number;
  name: string;
  seats: number;
  agreed: boolean;
  tags: string[];
  rooms: number[];
  from: string;
  to: string;
  guests: { name: string }[];
}

/** What the page starts with: everything but the id, which its hidden input carries. */
export const start: Omit<Booking, "id"> = {
  name: "",
  seats: 3,
  agreed: true,
  tags: ["quiet", "late"],
  rooms: [2],
  from: "2026-12-01",
  to: "2026-12-05",
  guests: [{ name: "Grace" }],
};

/** What is sent once the name is typed. */
export const booked: Booking = { ...start, id: 7, name: "Ada" };

export interface BookingPage {
  form: FormController<Booking>;
}
