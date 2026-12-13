# Drive

Store files, find email attachments and share them.

## Upload files

1. Open **Drive** from the apps menu.
2. Drop files on the page, or select **New → File upload**.

If an upload stops, select the same file again to resume it. Make folders with **New → New folder**.

## Share a file

1. Open the file's **More actions → Share**.
2. Choose who can open it:

| Option | Who gets access |
| --- | --- |
| Add people by email (**Can view** or **Can edit**) | Only those people |
| **Anyone with the link can view** | Anyone who has the link |

To stop link access, select **Turn off link**. Files others share with you are under **Shared with me**.

## Delete and restore

| Action | Result |
| --- | --- |
| **Move to trash** | Deleted forever after 30 days |
| **Restore** | Puts it back |
| **Delete forever** | **Cannot be undone** |

## Find things

- Use **Search in Drive**.
- Filter by photos, videos or documents.
- **Attachments** lists files from your email, with a link to each message.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| "Storage used" is full | Empty the trash, or ask your admin for more space |
| Shared link unavailable | The link was turned off or the file removed |
| No preview | Download the file |

## Related

- [Import Google Drive](../import.md#drive)

## External email invitations

Owners can invite any valid email address without creating a Mailflare account or enabling general public sharing. Local users retain account-based shares. External guests receive a separate private link valid for 30 days; it is a bearer credential, so recipients must not forward it. Viewers can preview and download. Editors can also rename items, create folders and upload files up to 10 MB within the shared folder. Guests cannot manage sharing, delete files, or sign into the workspace. Change/resend rotates the external link; remove access revokes it. A working outbound mailbox is required. Failed invitation delivery is shown in the sharing dialog. Apply database migrations before using the feature.
