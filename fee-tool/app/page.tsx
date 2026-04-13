"use client";

import type { Dispatch, ReactNode, SetStateAction } from "react";
import { useMemo, useState } from "react";

type FeeItem = { label: string; amount: string };
type CalcItem = { label: string; amount: number };

const LOAN_TYPES = {
  noncore: { label: "Non-Core (Custom Fees)", uw: 0, thirdPartyProcessing: 0, isVa: false, isCustom: true },
  standard: { label: "Standard (Conventional / VA Cash-Out)", uw: 1100, thirdPartyProcessing: 995, isVa: false, isCustom: false },
  nonqm: { label: "Non-QM / DSCR", uw: 1470, thirdPartyProcessing: 1295, isVa: false, isCustom: false },
  irrrl: { label: "VA IRRRL", uw: 500, thirdPartyProcessing: 650, isVa: true, isCustom: false },
} as const;

const UW_BUNDLE_STATES = ["IA", "NJ", "NC"];

const currency = (value: string | number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(Number(value || 0));

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function FeeBox({ title, total, items }: { title: string; total: number; items: CalcItem[] }) {
  return (
    <div className="fee-box">
      <div className="fee-box-header">
        <span>{title}</span>
        <span>{currency(total)}</span>
      </div>
      <div className="fee-box-body">
        {items.length ? (
          items.map((item) => (
            <div key={`${item.label}-${item.amount}`} className="fee-row">
              <span>{item.label}</span>
              <span>{currency(item.amount)}</span>
            </div>
          ))
        ) : (
          <div className="fee-empty">No line items yet.</div>
        )}
      </div>
    </div>
  );
}

function EditableSection({
  title,
  items,
  setItems,
}: {
  title: string;
  items: FeeItem[];
  setItems: Dispatch<SetStateAction<FeeItem[]>>;
}) {
  const addLine = () => setItems((prev) => [...prev, { label: "", amount: "" }]);
  const updateLine = (index: number, field: keyof FeeItem, value: string) => {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  };
  const removeLine = (index: number) => setItems((prev) => prev.filter((_, i) => i !== index));

  return (
    <section className="editable-section">
      <div className="editable-header">
        <h3>{title}</h3>
        <button type="button" className="secondary-button" onClick={addLine}>
          Add Line
        </button>
      </div>
      {items.map((item, index) => (
        <div key={`${title}-${index}`} className="editable-row">
          <input
            value={item.label}
            onChange={(e) => updateLine(index, "label", e.target.value)}
            placeholder="Fee name"
          />
          <input
            type="number"
            value={item.amount}
            onChange={(e) => updateLine(index, "amount", e.target.value)}
            placeholder="0"
          />
          <button type="button" className="secondary-button" onClick={() => removeLine(index)}>
            Remove
          </button>
        </div>
      ))}
    </section>
  );
}

export default function Page() {
  const [borrowerName, setBorrowerName] = useState("");
  const [coBorrowerName, setCoBorrowerName] = useState("");
  const [fileNumber, setFileNumber] = useState("");
  const [loanType, setLoanType] = useState<keyof typeof LOAN_TYPES>("standard");
  const [state, setState] = useState("CA");
  const [useBranchFee, setUseBranchFee] = useState(false);
  const [branchFee, setBranchFee] = useState("650");
  const [inHouseProcessing, setInHouseProcessing] = useState(true);
  const [includeCreditReportFee, setIncludeCreditReportFee] = useState(true);
  const [loanAmount, setLoanAmount] = useState("");
  const [propertyValue, setPropertyValue] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [apr, setApr] = useState("");
  const [term, setTerm] = useState("30 Year");
  const [occupancy, setOccupancy] = useState("Primary Residence");
  const [propertyType, setPropertyType] = useState("Detached");
  const [sectionAPointsMode, setSectionAPointsMode] = useState("none");
  const [sectionAPointsPercent, setSectionAPointsPercent] = useState("");
  const [sectionAPointsAmount, setSectionAPointsAmount] = useState("");
  const [creditMode, setCreditMode] = useState("none");
  const [lenderCreditAmount, setLenderCreditAmount] = useState("");
  const [lenderCreditPoints, setLenderCreditPoints] = useState("");
  const [sectionACustomItems, setSectionACustomItems] = useState<FeeItem[]>([]);
  const [cannotShopExtras, setCannotShopExtras] = useState<FeeItem[]>([]);
  const [sectionCItems, setSectionCItems] = useState<FeeItem[]>([]);
  const [sectionEItems, setSectionEItems] = useState<FeeItem[]>([]);
  const [sectionFItems, setSectionFItems] = useState<FeeItem[]>([]);
  const [sectionGItems, setSectionGItems] = useState<FeeItem[]>([]);
  const [sectionHItems, setSectionHItems] = useState<FeeItem[]>([]);
  const [loanOfficerName, setLoanOfficerName] = useState("");
  const [loanOfficerNmls, setLoanOfficerNmls] = useState("");
  const [loanOfficerPhone, setLoanOfficerPhone] = useState("");
  const [loanOfficerEmail, setLoanOfficerEmail] = useState("");
  const [notes, setNotes] = useState("");

  const normalizeItems = (items: FeeItem[]) =>
    items
      .filter((item) => item.label || item.amount)
      .map((item) => ({ label: item.label || "Line Item", amount: Number(item.amount || 0) }));

  const result = useMemo(() => {
    const config = LOAN_TYPES[loanType];
    const processingBase = useBranchFee ? Number(branchFee || 0) : 650;
    const adminBase = 275;
    const creditReport = 129;
    const loanAmountNumber = Number(loanAmount || 0);
    const sectionAPointsValue =
      sectionAPointsMode === "percent"
        ? loanAmountNumber * (Number(sectionAPointsPercent || 0) / 100)
        : Number(sectionAPointsAmount || 0);

    const isMO = state === "MO";
    const uwBundledState = UW_BUNDLE_STATES.includes(state);
    let sectionA: CalcItem[] = [];

    if (config.isCustom) {
      sectionA = normalizeItems(sectionACustomItems);
    } else if (config.isVa) {
      sectionA = [
        {
          label: "Origination",
          amount: processingBase + adminBase + config.uw + sectionAPointsValue,
        },
      ];
    } else {
      let adminFinal = adminBase;
      let processingShown = processingBase;
      let uwShown = config.uw;

      if (isMO && inHouseProcessing) {
        adminFinal += processingBase;
        processingShown = 0;
      }
      if (uwBundledState) {
        adminFinal += config.uw;
        uwShown = 0;
      }
      if (processingShown > 0) sectionA.push({ label: "Processing Fee", amount: processingShown });
      if (adminFinal > 0) sectionA.push({ label: "Admin Fee", amount: adminFinal });
      if (uwShown > 0) sectionA.push({ label: "Underwriting Fee", amount: uwShown });
      if (sectionAPointsMode !== "none") {
        sectionA.push({
          label:
            sectionAPointsMode === "percent"
              ? `Discount Points (${Number(sectionAPointsPercent || 0).toFixed(3)}%)`
              : "Discount Points",
          amount: sectionAPointsValue,
        });
      }
    }

    const cannotShop = config.isCustom
      ? normalizeItems(cannotShopExtras)
      : [
          ...(includeCreditReportFee ? [{ label: "Credit Report", amount: creditReport }] : []),
          ...(!inHouseProcessing
            ? [{ label: "3rd Party Processing Fee", amount: config.thirdPartyProcessing }]
            : []),
          ...normalizeItems(cannotShopExtras),
        ];

    const taxesGovFees = normalizeItems(sectionCItems);
    const canShop = normalizeItems(sectionEItems);
    const prepaids = normalizeItems(sectionFItems);
    const initialEscrow = normalizeItems(sectionGItems);
    const other = normalizeItems(sectionHItems);

    const originationTotal = sectionA.reduce((sum, item) => sum + item.amount, 0);
    const cannotShopTotal = cannotShop.reduce((sum, item) => sum + item.amount, 0);
    const taxesGovTotal = taxesGovFees.reduce((sum, item) => sum + item.amount, 0);
    const canShopTotal = canShop.reduce((sum, item) => sum + item.amount, 0);
    const prepaidsTotal = prepaids.reduce((sum, item) => sum + item.amount, 0);
    const initialEscrowTotal = initialEscrow.reduce((sum, item) => sum + item.amount, 0);
    const otherTotal = other.reduce((sum, item) => sum + item.amount, 0);
    const grossTotal =
      originationTotal +
      cannotShopTotal +
      taxesGovTotal +
      canShopTotal +
      prepaidsTotal +
      initialEscrowTotal +
      otherTotal;

    const lenderCredit =
      creditMode === "amount"
        ? Number(lenderCreditAmount || 0)
        : creditMode === "points"
          ? loanAmountNumber * (Number(lenderCreditPoints || 0) / 100)
          : 0;

    const warnings: string[] = [];
    if (isMO && inHouseProcessing) warnings.push("Missouri: processing fee bundled into admin fee.");
    if (uwBundledState) warnings.push("IA, NJ, and NC: underwriting fee bundled into admin fee.");
    if (config.isVa) warnings.push("VA IRRRL: processing, admin, and underwriting combined as origination.");
    if (!inHouseProcessing) warnings.push("Third-party processing fee included.");
    if (creditMode === "points" && !loanAmountNumber) warnings.push("Enter a loan amount to calculate lender credit from points.");
    if (sectionAPointsMode === "percent" && !loanAmountNumber) warnings.push("Enter a loan amount to calculate Section A points.");

    return {
      config,
      sectionA,
      cannotShop,
      taxesGovFees,
      canShop,
      prepaids,
      initialEscrow,
      other,
      originationTotal,
      cannotShopTotal,
      taxesGovTotal,
      canShopTotal,
      prepaidsTotal,
      initialEscrowTotal,
      otherTotal,
      lenderCredit,
      totalEstimatedFundsFromYou: Math.max(grossTotal - lenderCredit, 0),
      sectionAPointsValue,
      warnings,
    };
  }, [
    branchFee,
    cannotShopExtras,
    creditMode,
    includeCreditReportFee,
    inHouseProcessing,
    lenderCreditAmount,
    lenderCreditPoints,
    loanAmount,
    loanType,
    sectionACustomItems,
    sectionAPointsAmount,
    sectionAPointsMode,
    sectionAPointsPercent,
    sectionCItems,
    sectionEItems,
    sectionFItems,
    sectionGItems,
    sectionHItems,
    state,
    useBranchFee,
  ]);

  const copySummary = async () => {
    const lines = [
      loanOfficerName ? `Loan Officer: ${loanOfficerName}` : "",
      loanOfficerNmls ? `Loan Officer NMLS: ${loanOfficerNmls}` : "",
      loanOfficerPhone ? `Loan Officer Phone: ${loanOfficerPhone}` : "",
      loanOfficerEmail ? `Loan Officer Email: ${loanOfficerEmail}` : "",
      `Borrower(s): ${[borrowerName, coBorrowerName].filter(Boolean).join(", ") || "N/A"}`,
      fileNumber ? `File Number: ${fileNumber}` : "",
      `Loan Type: ${result.config.label}`,
      `State: ${state}`,
      propertyValue ? `Property Value: ${currency(propertyValue)}` : "",
      loanAmount ? `Loan Amount: ${currency(loanAmount)}` : "",
      `Origination Charges: ${currency(result.originationTotal)}`,
      `Total Estimated Funds From You: ${currency(result.totalEstimatedFundsFromYou)}`,
      notes ? `Notes: ${notes}` : "",
    ].filter(Boolean);

    await navigator.clipboard.writeText(lines.join("\n"));
  };

  return (
    <main className="page-shell">
      <div className="page-grid">
        <section className="panel input-panel">
          <div className="panel-heading">
            <div className="icon-badge">FT</div>
            <div>
              <h1>Fee Tool</h1>
              <p>Self-contained Next.js version for Vercel deployment.</p>
            </div>
          </div>

          <div className="field-grid">
            <Field label="Borrower"><input value={borrowerName} onChange={(e) => setBorrowerName(e.target.value)} /></Field>
            <Field label="Co-Borrower"><input value={coBorrowerName} onChange={(e) => setCoBorrowerName(e.target.value)} /></Field>
            <Field label="File Number"><input value={fileNumber} onChange={(e) => setFileNumber(e.target.value)} /></Field>
            <Field label="Loan Type">
              <select value={loanType} onChange={(e) => setLoanType(e.target.value as keyof typeof LOAN_TYPES)}>
                <option value="noncore">Non-Core (Custom Fees)</option>
                <option value="standard">Standard (Conventional / VA Cash-Out)</option>
                <option value="nonqm">Non-QM / DSCR</option>
                <option value="irrrl">VA IRRRL</option>
              </select>
            </Field>
            <Field label="State"><input value={state} maxLength={2} onChange={(e) => setState(e.target.value.toUpperCase())} /></Field>
            <Field label="Property Value"><input type="number" value={propertyValue} onChange={(e) => setPropertyValue(e.target.value)} /></Field>
            <Field label="Loan Amount"><input type="number" value={loanAmount} onChange={(e) => setLoanAmount(e.target.value)} /></Field>
            <Field label="Interest Rate %"><input type="number" step="0.001" value={interestRate} onChange={(e) => setInterestRate(e.target.value)} /></Field>
            <Field label="APR %"><input type="number" step="0.001" value={apr} onChange={(e) => setApr(e.target.value)} /></Field>
            <Field label="Term"><input value={term} onChange={(e) => setTerm(e.target.value)} /></Field>
            <Field label="Occupancy"><input value={occupancy} onChange={(e) => setOccupancy(e.target.value)} /></Field>
            <Field label="Property Type"><input value={propertyType} onChange={(e) => setPropertyType(e.target.value)} /></Field>
            <Field label="Loan Officer Name"><input value={loanOfficerName} onChange={(e) => setLoanOfficerName(e.target.value)} /></Field>
            <Field label="Loan Officer NMLS"><input value={loanOfficerNmls} onChange={(e) => setLoanOfficerNmls(e.target.value)} /></Field>
            <Field label="Loan Officer Phone"><input value={loanOfficerPhone} onChange={(e) => setLoanOfficerPhone(e.target.value)} /></Field>
            <Field label="Loan Officer Email"><input value={loanOfficerEmail} onChange={(e) => setLoanOfficerEmail(e.target.value)} /></Field>
          </div>

          <div className="divider" />

          <div className="toggle-card">
            <div>
              <div className="toggle-title">Use Branch Fee Override</div>
              <p>Default processing fee is $650 unless a branch fee is set.</p>
            </div>
            <button
              type="button"
              className={`toggle ${useBranchFee ? "is-on" : ""}`}
              onClick={() => setUseBranchFee((prev) => !prev)}
            >
              <span />
            </button>
          </div>

          {useBranchFee ? (
            <Field label="Branch Fee Amount">
              <input type="number" value={branchFee} onChange={(e) => setBranchFee(e.target.value)} />
            </Field>
          ) : null}

          <div className="toggle-card">
            <div>
              <div className="toggle-title">In-House Processing</div>
              <p>Turn off to add the third-party processing fee.</p>
            </div>
            <button
              type="button"
              className={`toggle ${inHouseProcessing ? "is-on" : ""}`}
              onClick={() => setInHouseProcessing((prev) => !prev)}
            >
              <span />
            </button>
          </div>

          <div className="toggle-card">
            <div>
              <div className="toggle-title">Include Credit Report Fee</div>
              <p>Turn off to remove the default credit report fee from Section B.</p>
            </div>
            <button
              type="button"
              className={`toggle ${includeCreditReportFee ? "is-on" : ""}`}
              onClick={() => setIncludeCreditReportFee((prev) => !prev)}
            >
              <span />
            </button>
          </div>

          <section className="subpanel">
            <h2>Section A Points</h2>
            <p>Add discount points into origination charges.</p>
            <div className="field-stack">
              <Field label="Points Type">
                <select value={sectionAPointsMode} onChange={(e) => setSectionAPointsMode(e.target.value)}>
                  <option value="none">No Section A points</option>
                  <option value="amount">Flat dollar amount</option>
                  <option value="percent">Percentage of loan amount</option>
                </select>
              </Field>
              {sectionAPointsMode === "amount" ? (
                <Field label="Points Amount">
                  <input type="number" value={sectionAPointsAmount} onChange={(e) => setSectionAPointsAmount(e.target.value)} />
                </Field>
              ) : null}
              {sectionAPointsMode === "percent" ? (
                <Field label="Points %">
                  <input type="number" step="0.001" value={sectionAPointsPercent} onChange={(e) => setSectionAPointsPercent(e.target.value)} />
                </Field>
              ) : null}
            </div>
          </section>

          <section className="subpanel">
            <h2>Lender Credit / Points</h2>
            <p>Add a flat credit or calculate it from points.</p>
            <div className="field-stack">
              <Field label="Credit Type">
                <select value={creditMode} onChange={(e) => setCreditMode(e.target.value)}>
                  <option value="none">No lender credit</option>
                  <option value="amount">Flat dollar amount</option>
                  <option value="points">Percentage in points</option>
                </select>
              </Field>
              {creditMode === "amount" ? (
                <Field label="Lender Credit Amount">
                  <input type="number" value={lenderCreditAmount} onChange={(e) => setLenderCreditAmount(e.target.value)} />
                </Field>
              ) : null}
              {creditMode === "points" ? (
                <Field label="Lender Credit Points %">
                  <input type="number" step="0.001" value={lenderCreditPoints} onChange={(e) => setLenderCreditPoints(e.target.value)} />
                </Field>
              ) : null}
            </div>
          </section>

          {loanType === "noncore" ? (
            <EditableSection title="Section A - Custom Origination Fees" items={sectionACustomItems} setItems={setSectionACustomItems} />
          ) : null}
          <EditableSection title="Additional Section B Fees" items={cannotShopExtras} setItems={setCannotShopExtras} />
          <EditableSection title="Section C - Taxes and Other Government Fees" items={sectionCItems} setItems={setSectionCItems} />
          <EditableSection title="Section E - Services Borrower Can Shop For" items={sectionEItems} setItems={setSectionEItems} />
          <EditableSection title="Section F - Prepaids" items={sectionFItems} setItems={setSectionFItems} />
          <EditableSection title="Section G - Initial Escrow Payment at Closing" items={sectionGItems} setItems={setSectionGItems} />
          <EditableSection title="Section H - Other" items={sectionHItems} setItems={setSectionHItems} />

          <Field label="Notes">
            <input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </section>

        <section className="panel worksheet-panel">
          <div className="worksheet-top">
            <div>
              <h2>ITEMIZED FEE WORKSHEET</h2>
            </div>
            <div className="contact-block">
              <div className="contact-name">{loanOfficerName || "Loan Officer"}</div>
              <div>NMLS: {loanOfficerNmls || "__________"}</div>
              <div>Phone: {loanOfficerPhone || "__________"}</div>
              <div>Email: {loanOfficerEmail || "__________"}</div>
            </div>
          </div>

          <div className="notice-banner">
            Your actual rate, payment, and cost could be higher. Get an official Loan Estimate before choosing a loan.
          </div>

          <div className="meta-row">
            <div>
              Borrower(s): <strong>{[borrowerName, coBorrowerName].filter(Boolean).join(", ") || "Not entered"}</strong>
              {fileNumber ? <> | File Number: <strong>{fileNumber}</strong></> : null}
            </div>
            <div>
              Preparation Date: <strong>04/10/2026</strong>
            </div>
          </div>

          <div className="summary-grid">
            <div><span>Property Value:</span><strong>{currency(propertyValue)}</strong></div>
            <div><span>Loan Amount:</span><strong>{currency(loanAmount)}</strong></div>
            <div><span>Total Loan Amt:</span><strong>{currency(loanAmount)}</strong></div>
            <div><span>Loan Purpose:</span><strong>{result.config.label}</strong></div>
            <div><span>Occupancy:</span><strong>{occupancy}</strong></div>
            <div><span>Property Type:</span><strong>{propertyType}</strong></div>
            <div><span>Product:</span><strong>{state ? `${state} Core Loan` : "Core Loan"}</strong></div>
            <div><span>Interest Rate:</span><strong>{`${Number(interestRate || 0).toFixed(3)}%`}</strong></div>
            <div><span>APR / Term:</span><strong>{`${Number(apr || 0).toFixed(3)}% / ${term}`}</strong></div>
          </div>

          <div className="worksheet-grid">
            <div className="stack">
              <FeeBox title="Origination Charges" total={result.originationTotal} items={result.sectionA} />
              <FeeBox title="Services Borrower Cannot Shop" total={result.cannotShopTotal} items={result.cannotShop} />
              <FeeBox title="Services Borrower Can Shop For" total={result.canShopTotal} items={result.canShop} />
            </div>
            <div className="stack">
              <FeeBox title="Taxes and Other Government Fees" total={result.taxesGovTotal} items={result.taxesGovFees} />
              <FeeBox title="Prepaids" total={result.prepaidsTotal} items={result.prepaids} />
              <FeeBox title="Initial Escrow Payment at Closing" total={result.initialEscrowTotal} items={result.initialEscrow} />
              <FeeBox title="Other" total={result.otherTotal} items={result.other} />
            </div>
          </div>

          {notes ? (
            <div className="notes-box">
              <strong>Notes:</strong> {notes}
            </div>
          ) : null}

          <div className="totals-card">
            <div className="totals-row">
              <span>Section A Points</span>
              <strong>{currency(result.sectionAPointsValue)}</strong>
            </div>
            <div className="totals-row">
              <span>Lender Credit</span>
              <strong>-{currency(result.lenderCredit)}</strong>
            </div>
            <div className="totals-row">
              <span>Total Estimated Funds From You</span>
              <strong>{currency(result.totalEstimatedFundsFromYou)}</strong>
            </div>
          </div>

          <button type="button" className="primary-button" onClick={copySummary}>
            Copy Worksheet Summary
          </button>

          {result.warnings.length > 0 ? (
            <div className="warnings-panel">
              <h3>Fee Rules Applied</h3>
              <div className="warnings-grid">
                {result.warnings.map((warning) => (
                  <div key={warning} className="warning-pill">
                    {warning}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
