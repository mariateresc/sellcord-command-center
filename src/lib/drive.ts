import { google } from "googleapis";

const FOLDER_IDS: Record<string, string> = {
  "Client-Facing": "10BvkruB_v-5JNVGh3M3wM5v8W2Md0si5",
  "Internal Processes": "1XLFBipV6FdEfVFAyDDGgzK822W5yrCA8",
  "Service-Specific": "1zRvgn_iUS1iifm4BCpUcRZYWgDpNcnmo",
  Onboarding: "1wDGudp1VW4wAClOYoSHhvBD6FOB1EB-I",
};

export function getOAuth2Client() {
  const client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
  if (process.env.GOOGLE_REFRESH_TOKEN) {
    client.setCredentials({ refresh_token: process.env.GOOGLE_REFRESH_TOKEN });
  }
  return client;
}

export async function saveDocToDrive(
  title: string,
  content: string,
  category: string
): Promise<string> {
  const auth = getOAuth2Client();
  const drive = google.drive({ version: "v3", auth });
  const docs = google.docs({ version: "v1", auth });

  const folderId = FOLDER_IDS[category] ?? FOLDER_IDS["Internal Processes"];

  const doc = await drive.files.create({
    requestBody: {
      name: title,
      mimeType: "application/vnd.google-apps.document",
      parents: [folderId],
    },
    fields: "id, webViewLink",
  });

  const docId = doc.data.id!;

  // Write content into the doc
  await docs.documents.batchUpdate({
    documentId: docId,
    requestBody: {
      requests: [
        {
          insertText: {
            location: { index: 1 },
            text: content,
          },
        },
      ],
    },
  });

  return doc.data.webViewLink ?? `https://docs.google.com/document/d/${docId}/edit`;
}

export function getAuthUrl(): string {
  const client = getOAuth2Client();
  return client.generateAuthUrl({
    access_type: "offline",
    scope: [
      "https://www.googleapis.com/auth/drive.file",
      "https://www.googleapis.com/auth/documents",
    ],
    prompt: "consent",
  });
}

export async function exchangeCode(code: string) {
  const client = getOAuth2Client();
  const { tokens } = await client.getToken(code);
  return tokens;
}
