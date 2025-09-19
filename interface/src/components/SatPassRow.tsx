import React from 'react'
import { PassInfo } from '../../electron/findPasses';

type Props = {
    satPass: PassInfo
}

const SatPassRow = ({ satPass }: Props) => {
    let aosStr = new Date(satPass.aos).toLocaleString([], { hour: '2-digit', minute: '2-digit' })
    let losStr = new Date(satPass.los).toLocaleString([], { hour: '2-digit', minute: '2-digit' })

    return (
        <tr><td>{satPass.satName}</td><td className="text-center">{aosStr}</td><td className="text-center">{losStr}</td></tr>
    )
}

export default SatPassRow