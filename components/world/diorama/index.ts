import type { ComponentType } from 'react'
import type * as THREE from 'three'
import type { Group } from 'three'
import type { ProjectNodeData } from '../worldConfig'
import GithubCabin from './GithubCabin'
import HackerOutpost from './HackerOutpost'
import Stable from './Stable'
import Greenhouse from './Greenhouse'
import PetPen from './PetPen'
import PotteryStudio from './PotteryStudio'
import CoffeeCart from './CoffeeCart'
import MessyRoom from './MessyRoom'
import CardboardCar from './CardboardCar'
import HomeComputer from './HomeComputer'
import BarbellRack from './BarbellRack'
import TerminalWall from './TerminalWall'
import CafeTable from './CafeTable'
import ApprovalGate from './ApprovalGate'
import WorkshopShed from './WorkshopShed'

export interface DioramaComponentProps {
  node: ProjectNodeData
  characterRef: React.RefObject<Group | null>
  onWalkTo: (pos: THREE.Vector3) => void
}

export const DIORAMAS: Record<string, ComponentType<DioramaComponentProps>> = {
  github: GithubCabin,
  hackshell: HackerOutpost,
  'horse-racing': Stable,
  'leafy-living': Greenhouse,
  nurchi: PetPen,
  claynote: PotteryStudio,
  perkolate: CoffeeCart,
  'tidy-up': MessyRoom,
  'cardboard-contraptions': CardboardCar,
  'c64-reference': HomeComputer,
  forge: BarbellRack,
  devtop: TerminalWall,
  fluente: CafeTable,
  'idiom-studio': ApprovalGate,
  'open-source': WorkshopShed,
}
