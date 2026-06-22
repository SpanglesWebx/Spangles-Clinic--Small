export const calculateDepreciation = ({ masters, openingAccounts, transactions, dateRange }) => {
  const assetMasters = masters.filter(m => m.category === "Current Assets" && m.ledgerName);

  let totalOpeningWDV = 0;
  let totalAdditions = 0;
  let totalDeletions = 0;
  let totalGrossBlock = 0;
  let totalDepreciationAmount = 0;
  let totalNetValue = 0;

  const start = new Date(dateRange.startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(dateRange.endDate);
  end.setHours(23, 59, 59, 999);

  const rows = assetMasters.flatMap(master => {
    let depreciationPercentage = 0;
    let displayName = master.ledgerName;
    const depMatch = master.ledgerName.match(/\(Dep:(\d+(\.\d+)?)%\)/i);
    if (depMatch) {
      depreciationPercentage = parseFloat(depMatch[1]);
      displayName = master.ledgerName.replace(depMatch[0], '').trim();
    }

    const openingExactAcc = openingAccounts[master.ledgerName] || { debit: 0, credit: 0 };
    const openingBaseAcc = master.ledgerName !== displayName ? (openingAccounts[displayName] || { debit: 0, credit: 0 }) : { debit: 0, credit: 0 };
    const openingExactAccManual = openingAccounts[`Manual: ${master.ledgerName}`] || { debit: 0, credit: 0 };
    const openingBaseAccManual = master.ledgerName !== displayName ? (openingAccounts[`Manual: ${displayName}`] || { debit: 0, credit: 0 }) : { debit: 0, credit: 0 };

    const openingWDV = (openingExactAcc.debit || 0) + (openingBaseAcc.debit || 0) + (openingExactAccManual.debit || 0) + (openingBaseAccManual.debit || 0)
      - ((openingExactAcc.credit || 0) + (openingBaseAcc.credit || 0) + (openingExactAccManual.credit || 0) + (openingBaseAccManual.credit || 0));

    const relevantTransactions = transactions.filter(t =>
      (t.category === master.ledgerName ||
        t.category === displayName ||
        t.category === `Manual: ${master.ledgerName}` ||
        t.category === `Manual: ${displayName}`) &&
      new Date(t.date) >= start && new Date(t.date) <= end
    );

    const currentDeletions = relevantTransactions
      .filter(t => t.type === 'Income')
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    const rowsForMaster = [];

    const mainGrossBlock = openingWDV - currentDeletions;
    const mainDiffDays = Math.round(Math.abs(end - start) / (1000 * 60 * 60 * 24));
    const mainDepr = (mainGrossBlock * depreciationPercentage / 100) * mainDiffDays / 365;

    let additionsList = relevantTransactions.filter(t => t.type === 'Expense');
    additionsList.sort((a, b) => new Date(a.date) - new Date(b.date));

    if (openingWDV === 0 && currentDeletions === 0 && additionsList.length > 0) {
      const firstAdd = additionsList.shift();
      const addDate = new Date(firstAdd.date);
      const addDiffTime = Math.abs(end - addDate);
      const addDiffDays = Math.round(addDiffTime / (1000 * 60 * 60 * 24));
      const addDepr = (firstAdd.amount * depreciationPercentage / 100) * addDiffDays / 365;

      const customDesc = firstAdd.description ? ` - ${firstAdd.description}` : '';

      rowsForMaster.push({
        name: displayName,
        description: `Purchased ${addDate.toLocaleDateString('en-GB')}${customDesc}`,
        openingWDV: firstAdd.amount,
        additions: 0,
        deletions: 0,
        grossBlock: firstAdd.amount,
        depreciationPercentage,
        depreciationAmount: addDepr,
        netValue: firstAdd.amount - addDepr,
        isAddition: false
      });

      totalOpeningWDV += firstAdd.amount;
      totalGrossBlock += firstAdd.amount;
      totalDepreciationAmount += addDepr;
      totalNetValue += (firstAdd.amount - addDepr);
    } else if (openingWDV > 0 || currentDeletions > 0) {
      rowsForMaster.push({
        name: displayName,
        description: '-',
        openingWDV,
        additions: 0,
        deletions: currentDeletions,
        grossBlock: mainGrossBlock,
        depreciationPercentage,
        depreciationAmount: mainDepr,
        netValue: mainGrossBlock - mainDepr,
        isAddition: false
      });

      totalOpeningWDV += openingWDV;
      totalDeletions += currentDeletions;
      totalGrossBlock += mainGrossBlock;
      totalDepreciationAmount += mainDepr;
      totalNetValue += (mainGrossBlock - mainDepr);
    }

    additionsList.forEach(add => {
      const addDate = new Date(add.date);
      const addDiffTime = Math.abs(end - addDate);
      const addDiffDays = Math.round(addDiffTime / (1000 * 60 * 60 * 24));
      const addDepr = (add.amount * depreciationPercentage / 100) * addDiffDays / 365;

      const customDesc = add.description ? ` - ${add.description}` : '';
      const formattedDate = addDate.toLocaleDateString('en-GB');

      rowsForMaster.push({
        name: displayName,
        description: `Additions ${formattedDate}${customDesc}`,
        openingWDV: 0,
        additions: add.amount,
        deletions: 0,
        grossBlock: add.amount,
        depreciationPercentage,
        depreciationAmount: addDepr,
        netValue: add.amount - addDepr,
        isAddition: true
      });

      totalAdditions += add.amount;
      totalGrossBlock += add.amount;
      totalDepreciationAmount += addDepr;
      totalNetValue += (add.amount - addDepr);
    });

    return rowsForMaster;
  });

  return {
    rows,
    totalOpeningWDV,
    totalAdditions,
    totalDeletions,
    totalGrossBlock,
    totalDepreciationAmount,
    totalNetValue
  };
};
