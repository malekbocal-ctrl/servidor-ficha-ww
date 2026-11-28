/* Wanted Warriors – monta o arquivo da cena do Owlbear Rodeo (sem depender do Owlbear: dá para testar sozinho).
   Formato "ww-owlbear" versão 1. Tudo em CASAS da grade do Owlbear (1 casa = dpi da cena):
   {formato, versao, exportado_em, grade:{dpi, tipo, escala},
    mapas:[{nome, url, mime, px:{w,h}, x, y, w, h, visivel}],              x,y = canto de cima à esquerda
    tokens:[{id, nome, url, camada, cx, cy, w, h, visivel}]}               cx,cy = centro do token */

export const CAMADAS_TOKEN = ["CHARACTER", "MOUNT", "PROP"];

/* Retângulo de uma imagem na cena (unidades da cena). Usa a caixa que o Owlbear informa;
   se não houver, calcula: o ponto grid.offset da imagem fica em position, e a imagem
   é ampliada de (dpi da cena / dpi da imagem) × scale. A rotação é ignorada. */
export function retangulo(it, dpiCena, caixa) {
  if (caixa && caixa.min && caixa.max && isFinite(caixa.min.x) && isFinite(caixa.max.x)) {
    return { x: caixa.min.x, y: caixa.min.y, w: caixa.max.x - caixa.min.x, h: caixa.max.y - caixa.min.y };
  }
  const k = dpiCena / ((it.grid && it.grid.dpi) || dpiCena);
  const sx = Math.abs((it.scale && it.scale.x) || 1) * k, sy = Math.abs((it.scale && it.scale.y) || 1) * k;
  const off = (it.grid && it.grid.offset) || { x: 0, y: 0 };
  const img = it.image || { width: 0, height: 0 };
  return { x: it.position.x - off.x * sx, y: it.position.y - off.y * sy, w: img.width * sx, h: img.height * sy };
}

function nomeDe(it) {
  const t = it.text && typeof it.text.plainText === "string" ? it.text.plainText.trim() : "";
  return (t || it.name || "").trim().slice(0, 60);
}
const r3 = (n) => Math.round(n * 1000) / 1000;

/* itens: OBR.scene.items.getItems(); caixas: {id: caixa} (opcional) */
export function montarCena(itens, grade, caixas) {
  const dpi = Number(grade.dpi) || 150, cx = caixas || {};
  const imagens = itens.filter((it) => it.type === "IMAGE" && it.image && it.image.url);
  const mapas = imagens.filter((it) => it.layer === "MAP")
    .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))
    .map((it) => {
      const r = retangulo(it, dpi, cx[it.id]);
      return { nome: nomeDe(it) || "Mapa", url: it.image.url, mime: it.image.mime || "",
        px: { w: it.image.width, h: it.image.height },
        x: r3(r.x / dpi), y: r3(r.y / dpi), w: r3(r.w / dpi), h: r3(r.h / dpi), visivel: it.visible !== false };
    });
  const tokens = imagens.filter((it) => CAMADAS_TOKEN.includes(it.layer) && !it.attachedTo)
    .map((it) => {
      const r = retangulo(it, dpi, cx[it.id]);
      return { id: it.id, nome: nomeDe(it) || "Token", url: it.image.url, camada: it.layer,
        cx: r3((r.x + r.w / 2) / dpi), cy: r3((r.y + r.h / 2) / dpi), w: r3(r.w / dpi), h: r3(r.h / dpi),
        visivel: it.visible !== false };
    });
  return { formato: "ww-owlbear", versao: 1, exportado_em: new Date().toISOString(),
    grade: { dpi, tipo: grade.tipo || "SQUARE", escala: grade.escala || "" }, mapas, tokens };
}
