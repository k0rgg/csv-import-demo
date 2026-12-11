"use strict";

const automationExamples = {
  webhook: { runs: 100, emptyPolls: 0, zapierActions: 200, makeOperations: 200 },
  polling: { runs: 120, emptyPolls: 2760, zapierActions: 120, makeOperations: 120 },
  branches: { runs: 200, emptyPolls: 0, zapierActions: 180, makeOperations: 225 },
};

function calculateUsage({ runs, emptyPolls, zapierActions, makeOperations }) {
  const amounts = [runs, emptyPolls, zapierActions, makeOperations];
  const makeCredits = runs + emptyPolls + makeOperations;
  if (amounts.some((amount) => !Number.isSafeInteger(amount) || amount < 0)
      || !Number.isSafeInteger(makeCredits)) {
    throw new RangeError("사용량은 범위 안의 0 이상 정수로 입력하세요.");
  }
  return { zapier: zapierActions, make: makeCredits, n8n: runs };
}

function comparePlan(usage, allowance, monthlyPrice) {
  if (allowance === null) {
    return { excess: null, price: null };
  }
  const excess = Math.max(0, usage - allowance);
  return { excess, price: excess === 0 ? monthlyPrice : null };
}
