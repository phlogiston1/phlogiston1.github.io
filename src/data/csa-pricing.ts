const farmMonth = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    month: "long",
});

const usd = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    trailingZeroDisplay: "stripIfInteger",
});
const percent = new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 2,
});

type DiscountSchedule = Readonly<Partial<Record<string, number>>>;

export function getCsaPricing(discounts?: DiscountSchedule | null, date = new Date()) {
    const month = farmMonth.format(date).toLowerCase();
    const factor = discounts?.[month] ?? 1;
    const multiplier = factor >= 0 && factor <= 1 ? factor : 1;

    return {
        discountLabel: multiplier < 1 ? `(-${percent.format(1 - multiplier)} early payment discount)` : "",
        formatPrice(price: number | string) {
            const dollars = typeof price === "number" ? price : Number(price.replace(/[$,]/g, ""));
            if (!Number.isFinite(dollars)) return String(price);

            const cents = Math.round(dollars * 100);
            const discountedCents = Math.round(cents * multiplier + Number.EPSILON * cents);
            return usd.format(discountedCents / 100);
        },
    };
}
