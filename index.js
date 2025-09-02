import { fetchPDF, mergePDFBuffer, uploadToS3 } from './utils.js';
import dotenv from 'dotenv';

dotenv.config({ path: './.env' });

const BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME;

export const handler = async (event) => {
    try {
        const body = JSON.parse(event.body);
        const { url1, url2 } = body;

        if (!url1 || !url2) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Both url1 and url2 are required' })
            };
        }

        const [pdf1Buffer, pdf2Buffer] = await Promise.all([fetchPDF(url1), fetchPDF(url2)]);

        console.log('buffers ready');

        const mergedPDFBuffer = await mergePDFBuffer(pdf1Buffer, pdf2Buffer);

        console.log('merged pdf');

        const now = new Date().toISOString();
        const filename = `${now}.pdf`;

        const mergedPDFUrl = await uploadToS3(mergedPDFBuffer, filename, BUCKET_NAME);

        return {
            statusCode: 200,
            body: JSON.stringify({ mergedPDFUrl })
        };

    } catch (err) {
        console.error(err);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Internal Server Error', details: err.message })
        };
    }
};
