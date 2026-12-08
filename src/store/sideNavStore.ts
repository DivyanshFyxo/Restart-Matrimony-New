import { create } from 'zustand';

type SideNavState = {
  open: boolean;
  /** Menu currently shown, so the drawer can highlight where you are. */
  activeMenuId: string | null;
  openSideNav: () => void;
  closeSideNav: () => void;
  setActiveMenu: (id: string | null) => void;
};

/** Global open state so any header menu button can present the same drawer. */
export const useSideNavStore = create<SideNavState>()((set) => ({
  open: false,
  activeMenuId: null,
  openSideNav: () => set({ open: true }),
  closeSideNav: () => set({ open: false }),
  setActiveMenu: (activeMenuId) => set({ activeMenuId }),
}));
