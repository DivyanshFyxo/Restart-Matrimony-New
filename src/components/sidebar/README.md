# Sidebar feature

The drawer lives here; each menu opens its own screen under `app/settings/`.

## Files

| File | Purpose |
| --- | --- |
| `menu.ts` | Single source of truth for groups, labels, icons and routes |
| `Sidebar.tsx` | Drawer shell (slide animation, scrim, header, groups, logout) |
| `SidebarProfileCard.tsx` | Account card at the top of the drawer |
| `SidebarMenuItem.tsx` | One drawer row |
| `screens/` | Shared building blocks for every settings screen |

## Add a new menu screen

1. Add an item to `SIDEBAR_MENU_GROUPS` in `menu.ts` (including the new `SidebarMenuId`).
2. Create `app/settings/<id>.tsx` and compose `SettingsScreen` + `SettingsSection` + `SettingsRow`:

   ```tsx
   import { SettingsRow, SettingsScreen, SettingsSection } from '@/components/sidebar/screens';

   export default function MyScreen() {
     return (
       <SettingsScreen title="My screen" subtitle="What it does" menuId="my-id">
         <SettingsSection title="Options">
           <SettingsRow label="An option" toggle onToggle={() => {}} />
         </SettingsSection>
       </SettingsScreen>
     );
   }
   ```

3. `menuId` highlights the matching drawer row. No extra root-layout registration is needed —
   `app/settings/_layout.tsx` already covers the whole folder.

`SettingsRow` supports switches (`toggle` + `onToggle`), single choices (`selected` + `onSelect`),
badges, values and navigation rows (`onPress`). Backend-dependent actions use `comingSoon()`
from `@/utils/notify` until an API exists.
