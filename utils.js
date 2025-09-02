import axios from 'axios';
import { PDFDocument } from 'pdf-lib';
import fs from 'fs';
import { s3 } from './client.js';
import { PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export async function fetchPDF(url) {
    try {
        const response = await axios({
            url,
            method: 'GET',
            headers: {
                'Content-Type': "application/json"
            },
            responseType: 'arraybuffer'
        });

        return Buffer.from(response.data);

    } catch (err) {
        console.log('Error fetching PDF');
        console.error(err);
    }
}

export async function mergePDFBuffer(buf1, buf2) {
    const pdf1 = await PDFDocument.load(buf1);
    const pdf2 = await PDFDocument.load(buf2);

    const merged = await PDFDocument.create();

    for(const src of [pdf1, pdf2]) {
        const pages = await merged.copyPages(src, src.getPageIndices());
        pages.forEach(p => merged.addPage(p));
    }

    const mergedBytes = await merged.save();
    return Buffer.from(mergedBytes)
}

export function savePDF(base64, filename) {
    const buffer = Buffer.from(base64, 'base64');
    fs.writeFileSync(filename, buffer);
    console.log('PDF Saved', filename);
}

export async function uploadToS3(buffer, filename, bucketName) {
    const params = {
        Bucket: bucketName,
        Key: filename,
        Body: buffer,
        ContentType: "application/pdf",
    }

    const command = new PutObjectCommand(params);
    await s3.send(command);

    console.log('PDF uploaded to S3');

    const getCommand = new GetObjectCommand({
        Bucket: bucketName,
        Key: filename
    });

    console.log('Signed URL Generated');

    const url = await getSignedUrl(s3, getCommand, { expiresIn: 3600 });

    return url;
}