import React, { useState } from 'react'
import { InicioOverviewView } from './views/InicioOverviewView'

type InicioViewMode = 'overview'

export default function InicioView() {
  const [_viewMode] = useState<InicioViewMode>('overview')
  return <InicioOverviewView />
}
