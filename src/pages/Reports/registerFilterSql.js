const escapeSql = (value) => String(value ?? "").replace(/'/g, "''");

export const selectedValues = (selection) => {
  const items = Array.isArray(selection) ? selection : selection ? [selection] : [];
  return items
    .map((item) => {
      if (item && typeof item === "object") return item.value ?? item.label ?? "";
      return item;
    })
    .map((value) => String(value ?? "").trim())
    .filter(Boolean);
};

/** Equals for one value, IN (...) for several. Null when nothing is selected. */
export const sqlEqualsOrIn = (column, selection) => {
  const values = selectedValues(selection);
  if (!values.length) return null;
  const quoted = values.map((value) => `'${escapeSql(value)}'`);
  if (quoted.length === 1) return `${column} = ${quoted[0]}`;
  return `${column} IN (${quoted.join(", ")})`;
};

export const appendSalespersonTransporterClauses = (conditions, filters) => {
  const salespersonClause = sqlEqualsOrIn("tsp.salesperson_id", filters?.selectedSalesperson);
  const transporterClause = sqlEqualsOrIn("tsp.transporter_id", filters?.selectedTransporter);
  if (salespersonClause) conditions.push(salespersonClause);
  if (transporterClause) conditions.push(transporterClause);
};
