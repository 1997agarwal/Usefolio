"""
State taxes on petrol and diesel, and the estimate built from them.

PPAC publishes real pump prices for four metros only. It also publishes every
state's tax rates. State tax is the main reason prices differ, so we take
Delhi's real price, work back to the price before state tax, and add another
state's tax. Freight is not included, so estimates usually come out a little low.

Each row holds the exact wording of the PPAC table (posted 12-08-2026) next to
our reading of it. When the wording changes, that state is left out until
someone updates the row: a missing price is better than a wrong one.

Left out on purpose, because the estimate was more than Rs 3.50 away from a
public listing on 29-12-2026 or could not be checked: Dadra and Nagar Haveli and Daman and Diu, Ladakh, Lakshadweep, Puducherry.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Tax:
    percent: float
    minimum: float = 0.0  # rupees per litre: the state charges whichever is higher
    surcharge: float = 0.0  # percent added on top of the tax itself
    per_litre: float = 0.0  # fixed cesses, or rebates if negative
    cess: float = 0.0  # percent charged on price plus tax
    on_commission: bool = False  # tax also applies to the dealer's commission (note 1 of the table)


# PPAC, effective December 2024: fixed rupees per litre, plus a percent of the price billed to the dealer.
DEALER_COMMISSION = {"petrol": (3.14403, 0.870), "diesel": (2.33251, 0.266)}


def pump_price(before_tax: float, fuel: str, tax: Tax) -> float:
    fixed, percent = DEALER_COMMISSION[fuel]
    commission = fixed
    for _ in range(20):  # commission depends on tax, and tax can depend on commission
        taxed = before_tax + (commission if tax.on_commission else 0)
        vat = max(taxed * tax.percent / 100, tax.minimum) * (1 + tax.surcharge / 100)
        state = vat + tax.per_litre + (taxed + vat) * tax.cess / 100
        commission = fixed + (before_tax + state) * percent / 100
    return before_tax + state + commission


def price_before_tax(pump: float, fuel: str, tax: Tax) -> float:
    low, high = 0.0, pump
    for _ in range(60):
        middle = (low + high) / 2
        if pump_price(middle, fuel, tax) < pump:
            low = middle
        else:
            high = middle
    return low


# state: (name in the PPAC table, petrol wording, petrol tax, diesel wording, diesel tax)
STATES: dict[str, tuple[str, str, Tax, str, Tax]] = {
    "Andaman and Nicobar": (
        "Andaman & Nicobar Islands",
        "0.01",
        Tax(1, on_commission=True),
        "0.01",
        Tax(1, on_commission=True),
    ),
    "Andhra Pradesh": (
        "Andhra Pradesh",
        "31% VAT + Rs.4/litre VAT+Rs.1/litre Road Development Cess and Vat thereon",
        Tax(31, per_litre=4 + 1 * 1.31),
        "22.25% VAT + Rs.4/litre VAT+Rs.1/litre Road Development Cess and Vat thereon",
        Tax(22.25, per_litre=4 + 1 * 1.2225),
    ),
    "Arunachal Pradesh": (
        "Arunachal Pradesh",
        "0.145",
        Tax(14.5),
        "0.07",
        Tax(7),
    ),
    "Assam": (
        "Assam",
        "24.77% or Rs.18.80 per litre whichever is higher",
        Tax(24.77, minimum=18.80),
        "22.19% OR Rs. 14.60 per litre whichever is higher Rebate of Rs. 1.50 per litre subject to minimum tax of Rs. 14.60 per litre",
        Tax(22.19, minimum=14.60 + 1.50, per_litre=-1.50),
    ),
    "Bihar": (
        "Bihar",
        "23.58% or Rs 16.65/Litre whichever is higher (30% Surcharge on VAT as irrecoverable tax)",
        Tax(23.58, minimum=16.65, surcharge=30),
        "16.37% or Rs 12.33/Litre whichever is higher (30% Surcharge on VAT as irrecoverable tax)",
        Tax(16.37, minimum=12.33, surcharge=30),
    ),
    "Chandigarh": (
        "Chandigarh",
        "Rs.10/KL cess +15.24% or Rs.12.42/Litre whichever is higher",
        Tax(15.24, minimum=12.42, per_litre=0.01, on_commission=True),
        "Rs.10/KL cess + 6.66% or Rs.5.07/Litre whichever is higher",
        Tax(6.66, minimum=5.07, per_litre=0.01, on_commission=True),
    ),
    "Chhattisgarh": (
        "Chhattisgarh",
        "24% VAT + Rs.2/litre VAT",
        Tax(24, per_litre=2),
        "23% VAT + Rs.1/litre VAT",
        Tax(23, per_litre=1),
    ),
    "Delhi": (
        "Delhi",
        "19.40% VAT",
        Tax(19.40, on_commission=True),
        "Rs.250/KL air ambience charges + 16.75% VAT",
        Tax(16.75, per_litre=0.25, on_commission=True),
    ),
    "Goa": (
        "Goa",
        "21.5% VAT + 0.5% Green cess",
        Tax(21.5 + 0.5),
        "17.5% VAT + 0.5% Green cess",
        Tax(17.5 + 0.5),
    ),
    "Gujarat": (
        "Gujarat",
        "13.7% VAT+ 4% Cess on Town Rate & VAT",
        Tax(13.7, cess=4, on_commission=True),
        "14.9% VAT + 4 % Cess on Town Rate & VAT",
        Tax(14.9, cess=4, on_commission=True),
    ),
    "Haryana": (
        "Haryana",
        "18.20% or Rs.14.50/litre whichever is higher as VAT+5% additional tax on VAT",
        Tax(18.20, minimum=14.50, surcharge=5, on_commission=True),
        "16.00% VAT or Rs.11.86/litre whichever is higher as VAT+5% additional tax on VAT",
        Tax(16, minimum=11.86, surcharge=5, on_commission=True),
    ),
    "Himachal Pradesh": (
        "Himachal Pradesh",
        "17.5% or Rs 13.50/Litre- whichever is higher + Rs.0.6 per litre cess",
        Tax(17.5, minimum=13.50, per_litre=0.6),
        "13.90% or Rs 10.40/Litre- whichever is higher+ Rs.0.6 per litre cess",
        Tax(13.9, minimum=10.40, per_litre=0.6),
    ),
    "Jammu and Kashmir": (
        "Jammu & Kashmir",
        "24% MST+ Rs.2/Litre employment cess, Rebate of Rs.3.50/Litre",
        Tax(24, per_litre=2 - 3.5),
        "16% MST+ Rs.1.00/Litre employment cess , Rebate of Rs.2.50/Litre",
        Tax(16, per_litre=1 - 2.5),
    ),
    "Jharkhand": (
        "Jharkhand",
        "22% on the sale price or Rs. 17.00 per litre , which ever is higher + Cess of Rs 1.00 per Ltr",
        Tax(22, minimum=17, per_litre=1),
        "22% on the sale price or Rs. 12.50 per litre , which ever is higher + Cess of Rs 1.00 per Ltr",
        Tax(22, minimum=12.50, per_litre=1),
    ),
    "Karnataka": (
        "Karnataka",
        "29.84% sales tax",
        Tax(29.84),
        "21.17% sales tax",
        Tax(21.17),
    ),
    "Kerala": (
        "Kerala",
        "30.08% sales tax+ Rs.1/litre additional sales tax + 1% cess , Social security cess Rs.2 per litre",
        Tax(30.08 * 1.01, per_litre=1 * 1.01 + 2),
        "22.76% sales tax+ Rs.1/litre additional sales tax + 1% cess , Social security cess Rs.2 per litre",
        Tax(22.76 * 1.01, per_litre=1 * 1.01 + 2),
    ),
    "Madhya Pradesh": (
        "Madhya Pradesh",
        "29 % VAT + Rs.2.5/litre VAT+1%Cess",
        Tax(29, per_litre=2.5, cess=1, on_commission=True),
        "19% VAT+ Rs.1.5/litre VAT+1% Cess",
        Tax(19, per_litre=1.5, cess=1, on_commission=True),
    ),
    "Maharashtra": (
        "Maharashtra (Rest of State)",
        "25% VAT+ Rs.5.12/Litre additional tax",
        Tax(25, per_litre=5.12),
        "21% VAT",
        Tax(21),
    ),
    "Manipur": (
        "Manipur",
        "25% VAT",
        Tax(25),
        "13.5% VAT",
        Tax(13.5),
    ),
    "Meghalaya": (
        "Meghalaya",
        "13.50% or Rs13.50/Litre- whichever is higher (Rs.0.10/Litre pollution surcharge)",
        Tax(13.5, minimum=13.50, per_litre=0.1, on_commission=True),
        "5% or Rs 9.50/Litre- whichever is higher (Rs.0.10/Litre pollution surcharge)",
        Tax(5, minimum=9.50, per_litre=0.1, on_commission=True),
    ),
    "Mizoram": (
        "Mizoram",
        "18%, Social Infrastructure and Services Cess Rs 2000/KL, Road Maintenance Cess Rs 2000/KL",
        Tax(18, per_litre=2 + 2),
        "10%, Social Infrastructure and Services Cess Rs 2000/KL, Road Maintenance Cess Rs 2000/KL",
        Tax(10, per_litre=2 + 2),
    ),
    "Nagaland": (
        "Nagaland",
        "21.75% VAT or Rs. 16.94/litre whichever is higher",
        Tax(21.75, minimum=16.94),
        "17.20% VAT or Rs. 12.83/litre whichever is higher",
        Tax(17.2, minimum=12.83),
    ),
    "Odisha": (
        "Odisha",
        "28% VAT",
        Tax(28),
        "24% VAT",
        Tax(24),
    ),
    "Punjab": (
        "Punjab",
        "Rs.2050/KL (cess)+ Rs.0.10 per Litre (Urban Transport Fund) + 0.25 per Litre (Special Infrastructure Development Fee)+16.58% VAT plus 10% additional tax or Rs.14.93/Litre whichever is higher",
        Tax(16.58 * 1.1, minimum=14.93, per_litre=2.05 + 0.10 + 0.25, on_commission=True),
        "Rs.1050/KL (cess) + Rs.0.10 per Litre (Urban Transport Fund) +0.25 per Litre (Special Infrastructure Development Fee) + 13.1% VAT plus 10% additional tax and or Rs.10.94/Litre whichever is higher",
        Tax(13.1 * 1.1, minimum=10.94, per_litre=1.05 + 0.10 + 0.25, on_commission=True),
    ),
    "Rajasthan": (
        "Rajasthan",
        "29.04% VAT+Rs 1500/KL road development cess",
        Tax(29.04, per_litre=1.5, on_commission=True),
        "17.30% VAT+ Rs.1750/KL road development cess",
        Tax(17.3, per_litre=1.75, on_commission=True),
    ),
    "Sikkim": (
        "Sikkim",
        "22% VAT+ Rs.4000/KL cess",
        Tax(22, per_litre=4),
        "12% VAT + Rs.3500/KL cess",
        Tax(12, per_litre=3.5),
    ),
    "Tamil Nadu": (
        "Tamil Nadu",
        "13% + Rs.11.52 per litre",
        Tax(13, per_litre=11.52),
        "11% + Rs.9.62 per litre",
        Tax(11, per_litre=9.62),
    ),
    "Telangana": (
        "Telangana",
        "35.20% VAT",
        Tax(35.2),
        "27% VAT",
        Tax(27),
    ),
    "Tripura": (
        "Tripura",
        "17.50% VAT+ 3% Tripura Road Development Cess",
        Tax(17.5 + 3),
        "10.00% VAT+ 3% Tripura Road Development Cess",
        Tax(10 + 3),
    ),
    "Uttar Pradesh": (
        "Uttar Pradesh",
        "19.36% or Rs 14.85/Litre whichever is higher",
        Tax(19.36, minimum=14.85),
        "17.08% or Rs 10.41/Litre whichever is higher",
        Tax(17.08, minimum=10.41),
    ),
    "Uttarakhand": (
        "Uttarakhand",
        "16.97% or Rs 13.14 Per Ltr whichever is greater",
        Tax(16.97, minimum=13.14),
        "17.15% or Rs Rs 10.41 Per Ltr whichever is greater",
        Tax(17.15, minimum=10.41),
    ),
    "West Bengal": (
        "West Bengal",
        "25% or Rs.13.12/litre whichever is higher as sales tax+ Rs.1000/KL cess(20% Additional tax on VAT as irrecoverable tax)",
        Tax(25, minimum=13.12, surcharge=20, per_litre=1),
        "17% or Rs.7.70/litre whichever is higher as sales tax + Rs 1000/KL cess (20% Additional tax on VAT as irrecoverable tax)",
        Tax(17, minimum=7.70, surcharge=20, per_litre=1),
    ),
}
