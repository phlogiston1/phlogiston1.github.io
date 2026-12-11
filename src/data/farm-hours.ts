import general from "./general.json";

export const farmWeekday = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
});

const weekdays = [
    ["Mon", "Monday"],
    ["Tue", "Tuesday"],
    ["Wed", "Wednesday"],
    ["Thu", "Thursday"],
    ["Fri", "Friday"],
    ["Sat", "Saturday"],
    ["Sun", "Sunday"],
] as const;

export const farmHours = weekdays.map(([day, label]) => ({
    day,
    label,
    hours: (typeof general.hours === "string" ? general.hours : general.hours?.[day])?.trim() || "Hours unavailable",
}));
