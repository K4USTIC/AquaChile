
const officeParser = require("officeparser");
const WordExtractor = require("word-extractor");

const extractorWord = new WordExtractor();

async function extraerTextoCV(buffer, nombreArchivo) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    const error = new Error("El archivo CV está vacío o no es válido.");
    error.status = 400;
    throw error;
  }

  const extension = nombreArchivo
    .toLowerCase()
    .split(".")
    .pop();

  let texto = "";

  try {
    if (extension === "pdf" || extension === "docx") {
      const ast = await officeParser.parseOffice(buffer);
      const resultado = await ast.to("text");
      texto = resultado.value;
    } else if (extension === "doc") {
      const documento = await extractorWord.extract(buffer);
      texto = documento.getBody();
    } else {
      const error = new Error(
        "Formato de CV no compatible. Utiliza PDF, DOC o DOCX."
      );
      error.status = 400;
      throw error;
    }
  } catch (error) {
    if (error.status) throw error;

    const errorLectura = new Error(
      "No se pudo leer el contenido del CV. Comprueba que el documento no esté dañado o protegido."
    );
    errorLectura.status = 422;
    throw errorLectura;
  }

  texto = texto.trim();

  if (!texto) {
    const error = new Error(
      "No se encontró texto en el CV. Comprueba que el documento contenga texto seleccionable."
    );
    error.status = 422;
    throw error;
  }

  return texto;
}

module.exports = {
  extraerTextoCV,
};
