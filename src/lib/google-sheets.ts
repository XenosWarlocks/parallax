import { google } from 'googleapis'

interface SheetLeadData {
  eventName: string;
  fullName: string;
  designation: string;
  company: string;
  email: string;
  phone: string;
  linkedinUrl: string;
  notes: string;
}

/**
 * Appends a row to Google Sheets using service account JWT auth
 */
export async function appendLeadToSheet(leadData: SheetLeadData): Promise<boolean> {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL
  const privateKey = process.env.GOOGLE_PRIVATE_KEY
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID

  if (!email || !privateKey || !spreadsheetId) {
    console.warn(
      'Google Sheets environment variables are not fully configured. Skipping sheet sync.'
    )
    return false
  }

  try {
    // Format private key to support newlines properly
    const formattedKey = privateKey.replace(/\\n/g, '\n')

    const auth = new google.auth.JWT({
      email,
      key: formattedKey,
      scopes: ['https://www.googleapis.com/auth/spreadsheets']
    })

    const sheets = google.sheets({ version: 'v4', auth })

    // Rows: Date, Event, Name, Designation, Company, Email, Phone, LinkedIn, Notes
    const rowValues = [
      new Date().toISOString().split('T')[0], // YYYY-MM-DD
      leadData.eventName || 'N/A',
      leadData.fullName || 'N/A',
      leadData.designation || 'N/A',
      leadData.company || 'N/A',
      leadData.email || 'N/A',
      leadData.phone || 'N/A',
      leadData.linkedinUrl || 'N/A',
      leadData.notes || '',
    ]

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: 'Sheet1!A:I',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [rowValues],
      },
    })

    console.log('Successfully appended lead to Google Sheets.')
    return true
  } catch (error) {
    console.error('Failed to append lead to Google Sheets:', error)
    return false
  }
}
