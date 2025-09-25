import React from 'react'
import { TLEEntry } from '../../../electron/findPasses'

type Props = { tleEntry: TLEEntry }

const SatCard = ({ tleEntry }: Props) => {
    let satID = tleEntry.line1.slice(2, 7)
    const y = parseInt(tleEntry.line1.slice(18, 20), 10);
    const d = parseFloat(tleEntry.line1.slice(20, 32));
    const year = y < 57 ? 2000 + y : 1900 + y;
    const date = new Date(Date.UTC(year, 0));
    date.setUTCDate(Math.floor(d));
    const epochDate = date.toISOString().slice(0, 10);

    return (
        <tr>
            <td>{satID}</td>
            <td>{tleEntry.name}</td>
            <td>{epochDate}</td>
        </tr>
    )
}

export default SatCard