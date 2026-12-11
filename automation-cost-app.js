"use strict";

const form = document.querySelector("#calculator");
const fields = form.elements;
const english = document.documentElement.lang === "en";
const locale = english ? "en-US" : "ko-KR";
const numbers = new Intl.NumberFormat(locale);
const rows = document.querySelectorAll("[data-platform]");
const fieldNames = ["runs", "emptyPolls", "zapierActions", "makeOperations"];

function optionalNumber(name) {
  const field = fields.namedItem(name);
  return field.value !== "" && field.validity.valid ? field.valueAsNumber : null;
}

function render() {
  let usage;
  try {
    const inputs = Object.fromEntries(fieldNames.map((name) => [name, optionalNumber(name)]));
    usage = calculateUsage(inputs);
    document.querySelector("#usage-error").textContent = "";
  } catch (error) {
    document.querySelector("#usage-error").textContent = english
      ? "Enter a nonnegative whole number in each usage field."
      : error.message;
  }

  const currency = new Intl.NumberFormat(locale, {
    style: "currency", currency: fields.namedItem("currency").value,
  });

  for (const row of rows) {
    const platform = row.dataset.platform;
    const amount = usage?.[platform];
    const allowance = optionalNumber(platform + "Allowance");
    const monthlyPrice = optionalNumber(platform + "Price");
    const usageCell = row.querySelector(".usage");
    const planCell = row.querySelector(".plan");
    const costCell = row.querySelector(".cost");
    if (amount === undefined) {
      usageCell.textContent = "—";
      planCell.textContent = "—";
      costCell.textContent = "—";
      continue;
    }
    const result = comparePlan(amount, allowance, monthlyPrice);
    usageCell.textContent = numbers.format(amount);
    if (!fields.namedItem(platform + "Allowance").validity.valid ||
        !fields.namedItem(platform + "Price").validity.valid) {
      planCell.textContent = english ? "Check inputs" : "입력 확인";
      costCell.textContent = "—";
      continue;
    }
    if (result.excess === null) {
      planCell.textContent = english ? "Add limit" : "포함량 미입력";
    } else if (result.excess > 0) {
      planCell.textContent = numbers.format(result.excess) + (english ? " over" : " 초과");
    } else {
      planCell.textContent = english ? "Covered" : "한도 내";
    }
    if (result.price !== null) {
      costCell.textContent = currency.format(result.price);
    } else if (result.excess > 0) {
      costCell.textContent = english ? "Check rates" : "견적 필요";
    } else {
      costCell.textContent = "—";
    }
  }
}

form.addEventListener("input", render);
form.addEventListener("submit", (event) => event.preventDefault());
document.querySelector("#example").addEventListener("change", (event) => {
  const example = automationExamples[event.target.value];
  if (!example) return;
  for (const name of fieldNames) {
    fields.namedItem(name).value = example[name];
  }
  render();
});
for (const name of fieldNames) {
  fields.namedItem(name).addEventListener("input", () => {
    document.querySelector("#example").value = "custom";
  });
}
render();
