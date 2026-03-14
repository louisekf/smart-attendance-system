import fs from 'fs';

async function testEndpoints() {
    const baseUrl = 'https://obtzb25mag.execute-api.us-east-1.amazonaws.com/prod';
    let output = '';

    // Test GET /classes
    const resClassesGet = await fetch(`${baseUrl}/classes`);
    output += `GET /classes -> ${resClassesGet.status} ${await resClassesGet.text()}\n`;

    // Test POST /classes
    const resClassesPost = await fetch(`${baseUrl}/classes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ niveau: 'L1', filiere: 'Info', annee: '2023' })
    });
    output += `POST /classes -> ${resClassesPost.status} ${await resClassesPost.text()}\n`;

    // Test GET /students
    const resStudentsGet = await fetch(`${baseUrl}/students?classeId=testclasse`);
    output += `GET /students -> ${resStudentsGet.status} ${await resStudentsGet.text()}\n`;

    // Test POST /students
    const resStudentsPost = await fetch(`${baseUrl}/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classeId: 'testclasse', nom: 'Test', prenom: 'User', niveau: 'L1', filiere: 'Info', photoBase64: 'base64', photoFormat: 'jpg' })
    });
    output += `POST /students -> ${resStudentsPost.status} ${await resStudentsPost.text()}\n`;

    // Test GET /upload-url
    const resUploadUrl = await fetch(`${baseUrl}/upload-url?filename=test.jpg`);
    output += `GET /upload-url -> ${resUploadUrl.status} ${await resUploadUrl.text()}\n`;

    fs.writeFileSync('results.txt', output);
}

testEndpoints().catch(console.error);
