const API = "https://public-api.olaclick.app/v1";
const SITE_URL = "https://ki-delicia-17.ola.click/products";
const KV_PREFERIDO = "KIDELICIA_ORDERS";
const GEMINI_MODEL = "gemini-3.5-flash-lite";
const TEMPO_HISTORICO = 28800;
const TEMPO_LIMITE_GEMINI = 5500;
// Modelos de reserva, usados automaticamente se o principal falhar ou estiver sobrecarregado
const GEMINI_RESERVA = ["gemini-3.1-flash-lite", "gemini-2.5-flash-lite"];
const PIX_TITULAR = "Marcelo Junio";
const PIX_CHAVE = "46719012000171";
// Preencha se quiser fixar um horário manual; se vazio, o robô lê automaticamente o horário ativado no site!
const HORARIO_FUNCIONAMENTO = "";
// URL do Painel de Monitoramento e Histórico em Tempo Real (preenchido automaticamente)
const PAINEL_URL = "";
// Memória permanente de correções ensinadas pelo dono no painel
let CORRECOES_APRENDIDAS = [];
// Controles automáticos em tempo real (atualizados ao vivo pelo painel sem re-colar o código!)
let RUNTIME_CONFIG = {
  roboAtivo: true,
  pausaAutoEquipe: true,
  minutosPausaEquipe: 20,
  avisoTemporario: "",
  // 🔔 Alertas no celular (preenchidos ao vivo pelo painel ou pelas variáveis NTFY_TOPIC / TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID)
  ntfyTopico: "",
  ntfyServidor: "https://ntfy.sh",
  telegramBotToken: "",
  telegramChatId: "",
  alertaReclamacao: true,
  alertaRoca: true
};
// Catálogo oficial completo com todos os IDs, tamanhos e preços exatos do site Ki-Delícia
const CATALOGO_OFICIAL_KIDELICIA = [{"id":"6b434e30-394f-11ee-8cc1-a772b545d6ec","name":"Novidades","slug":"novidades","visible":true,"products":[{"id":"9d94ef63-40f4-4dd0-b900-f2f95b472a04","name":"Molhos","description":"","visible":true,"variants":[{"id":"9efb6756-5ad6-4cff-8685-19610d771842","name":"Maionese sabor churrasco","price":3,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a1bb827a-b924-414d-8ac8-ec6110bb47c9","name":"Maionese  sabor Rose","price":3,"stock":0,"manual_available":false,"availability_status":"SOLD_OUT","visible":false},{"id":"a31bc8e5-b81e-4877-97c3-13c87ad1708a","name":"Maionese sabor alho","price":3,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"a262802a-3385-4e37-82bf-da3da214fdbf","name":"Pastel","description":"","visible":true,"variants":[{"id":"a262802a-370c-4264-8a5a-119885a05e5a","name":"Queijo","price":8,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a262806d-f503-4858-a10c-1a0a127f13b6","name":"Pizza ( presunto e queijo)","price":8,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a2628071-148f-45b6-9340-32b540caea8f","name":"Frango com catupiry","price":10,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]}]},{"id":"c085fe70-ca7f-11ec-b561-cbbf762975e6","name":"Pizzas🍕","slug":"pizzas","visible":true,"products":[{"id":"9ff8b6cb-b3b1-4ae4-95cc-add83dd54051","name":"Strogonoff de Frango","description":"Molho,  mussarela,  strogonoff de frango e batata palha.","visible":true,"variants":[{"id":"9ff8b6cb-b6c7-4c13-8216-f2fbf37d5be7","name":"Grande 8 fatias","price":70,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"9ff8b79f-2fe0-40ba-9f59-1ff398ca5e9c","name":"Média 6 fatias","price":60,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"a6dd0740-ca81-11ec-9d69-57f5e94077ed","name":"Borda","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"a7448a00-ca81-11ec-9b64-554bf3b00c7b","name":"Borda de cheddar","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a712cb50-ca81-11ec-a978-d3a88cbf4d27","name":"Borda de catupiry","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"0b379370-cfd7-11ec-aab9-45613af5b2b0","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"cba99b70-60e3-11ef-9415-7de7059d9832","name":"Borda de chocolate","price":10,"visible":false,"raw_visible":true,"availability_status":"SOLD_OUT"}]},{"id":"c2b44be0-4ffc-11ed-9100-139b8a055a2f","name":"ACRECENTAR NA PIZZA","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"9d816caf-1fa9-4f1c-ac25-452542607164","name":"MAIONESE VERDE","price":1,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"c2b75a30-4ffc-11ed-a9dc-81b33a41e760","name":"CHEDDAR","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2ba0820-4ffc-11ed-bc6c-29a172571786","name":"CATUPIRY","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bbdee0-4ffc-11ed-9f19-ed040f7258e1","name":"OVO","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bddb00-4ffc-11ed-96c6-6dbd60ce39b8","name":"BACON","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bf9780-4ffc-11ed-93a8-db925316713e","name":"CALABRESA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c161b0-4ffc-11ed-803d-87ca177bd3e4","name":"MUSSARELA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c32f30-4ffc-11ed-b76b-0136fc90f4be","name":"PRESUNTO","price":6,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f259f-e87d-418e-ac7e-5663bd9408e5","name":"FRANGO","price":7,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"}]},{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]}]},{"id":"c0dad2f0-ca7f-11ec-b9ab-591ad8cfda68","name":"Pizza Calabresa","description":"Molho de Tomate, Mussarela, Calabresa, Cebola e Orégano.","visible":true,"variants":[{"id":"c0dbeae0-ca7f-11ec-aeac-b51a2185793e","name":"","price":0,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"870c5070-ca86-11ec-9ad2-471b69824f68","name":"Escolha o tamanho","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"874142f0-ca86-11ec-8665-f14e6f6d124d","name":"*Grande* 8 fatias","price":60,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"8774c560-ca86-11ec-927b-b37b73858573","name":"*Media* 6 fatias","price":50,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a8027ba0-ca86-11ec-9589-e5bac2739061","name":"Gigante","price":40,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"a6dd0740-ca81-11ec-9d69-57f5e94077ed","name":"Borda","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"a7448a00-ca81-11ec-9b64-554bf3b00c7b","name":"Borda de cheddar","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a712cb50-ca81-11ec-a978-d3a88cbf4d27","name":"Borda de catupiry","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"0b379370-cfd7-11ec-aab9-45613af5b2b0","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"cba99b70-60e3-11ef-9415-7de7059d9832","name":"Borda de chocolate","price":10,"visible":false,"raw_visible":true,"availability_status":"SOLD_OUT"}]},{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"c2b44be0-4ffc-11ed-9100-139b8a055a2f","name":"ACRECENTAR NA PIZZA","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"9d816caf-1fa9-4f1c-ac25-452542607164","name":"MAIONESE VERDE","price":1,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"c2b75a30-4ffc-11ed-a9dc-81b33a41e760","name":"CHEDDAR","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2ba0820-4ffc-11ed-bc6c-29a172571786","name":"CATUPIRY","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bbdee0-4ffc-11ed-9f19-ed040f7258e1","name":"OVO","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bddb00-4ffc-11ed-96c6-6dbd60ce39b8","name":"BACON","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bf9780-4ffc-11ed-93a8-db925316713e","name":"CALABRESA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c161b0-4ffc-11ed-803d-87ca177bd3e4","name":"MUSSARELA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c32f30-4ffc-11ed-b76b-0136fc90f4be","name":"PRESUNTO","price":6,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f259f-e87d-418e-ac7e-5663bd9408e5","name":"FRANGO","price":7,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"}]}]},{"id":"ce4db820-cb0b-11ec-9d60-0f2e1c6bd9be","name":"Bacon","description":"Molho de Tomate, Mussarela,Cebola, Bacon e Orégano.","visible":true,"variants":[{"id":"ce4ef340-cb0b-11ec-8879-99b55e5af006","name":"Grande 8 fatias","price":60,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"9ec50e5e-c903-4367-a32b-01a49cbf7ba6","name":"Média 6 fatias","price":50,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"a6dd0740-ca81-11ec-9d69-57f5e94077ed","name":"Borda","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"a7448a00-ca81-11ec-9b64-554bf3b00c7b","name":"Borda de cheddar","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a712cb50-ca81-11ec-a978-d3a88cbf4d27","name":"Borda de catupiry","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"0b379370-cfd7-11ec-aab9-45613af5b2b0","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"cba99b70-60e3-11ef-9415-7de7059d9832","name":"Borda de chocolate","price":10,"visible":false,"raw_visible":true,"availability_status":"SOLD_OUT"}]},{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"c2b44be0-4ffc-11ed-9100-139b8a055a2f","name":"ACRECENTAR NA PIZZA","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"9d816caf-1fa9-4f1c-ac25-452542607164","name":"MAIONESE VERDE","price":1,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"c2b75a30-4ffc-11ed-a9dc-81b33a41e760","name":"CHEDDAR","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2ba0820-4ffc-11ed-bc6c-29a172571786","name":"CATUPIRY","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bbdee0-4ffc-11ed-9f19-ed040f7258e1","name":"OVO","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bddb00-4ffc-11ed-96c6-6dbd60ce39b8","name":"BACON","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bf9780-4ffc-11ed-93a8-db925316713e","name":"CALABRESA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c161b0-4ffc-11ed-803d-87ca177bd3e4","name":"MUSSARELA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c32f30-4ffc-11ed-b76b-0136fc90f4be","name":"PRESUNTO","price":6,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f259f-e87d-418e-ac7e-5663bd9408e5","name":"FRANGO","price":7,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"}]}]},{"id":"17b85b90-ca80-11ec-8830-1b06ac6ce65a","name":"Pizza Moda Da Casa","description":"Molho de Tomate, Mussarela, Tomate, Pimentao, Cebola, Calabresa e Orégano.","visible":true,"variants":[{"id":"17b97c40-ca80-11ec-934e-8bc89216451d","name":"Grande 8 fatias","price":60,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"9ec50f11-5357-4b04-b44a-9a071f1fc302","name":"Média 6 fatias","price":50,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"a6dd0740-ca81-11ec-9d69-57f5e94077ed","name":"Borda","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"a7448a00-ca81-11ec-9b64-554bf3b00c7b","name":"Borda de cheddar","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a712cb50-ca81-11ec-a978-d3a88cbf4d27","name":"Borda de catupiry","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"0b379370-cfd7-11ec-aab9-45613af5b2b0","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"cba99b70-60e3-11ef-9415-7de7059d9832","name":"Borda de chocolate","price":10,"visible":false,"raw_visible":true,"availability_status":"SOLD_OUT"}]},{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"c2b44be0-4ffc-11ed-9100-139b8a055a2f","name":"ACRECENTAR NA PIZZA","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"9d816caf-1fa9-4f1c-ac25-452542607164","name":"MAIONESE VERDE","price":1,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"c2b75a30-4ffc-11ed-a9dc-81b33a41e760","name":"CHEDDAR","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2ba0820-4ffc-11ed-bc6c-29a172571786","name":"CATUPIRY","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bbdee0-4ffc-11ed-9f19-ed040f7258e1","name":"OVO","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bddb00-4ffc-11ed-96c6-6dbd60ce39b8","name":"BACON","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bf9780-4ffc-11ed-93a8-db925316713e","name":"CALABRESA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c161b0-4ffc-11ed-803d-87ca177bd3e4","name":"MUSSARELA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c32f30-4ffc-11ed-b76b-0136fc90f4be","name":"PRESUNTO","price":6,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f259f-e87d-418e-ac7e-5663bd9408e5","name":"FRANGO","price":7,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"}]}]},{"id":"daeb2c90-cb0b-11ec-b562-937e9ffe14f8","name":"Pizza Frango com Catupiry","description":"Molho de Tomate, Frango Desfiado, Milho, Catupiry e Orégano.","visible":true,"variants":[{"id":"daec4720-cb0b-11ec-b293-6347daf06c82","name":"GRANDE 8 FATIAS","price":70,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"9ec50d52-2f39-4347-a6be-496a49bf6437","name":"MÉDIA 6 FATIAS","price":60,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"a6dd0740-ca81-11ec-9d69-57f5e94077ed","name":"Borda","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"a7448a00-ca81-11ec-9b64-554bf3b00c7b","name":"Borda de cheddar","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a712cb50-ca81-11ec-a978-d3a88cbf4d27","name":"Borda de catupiry","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"0b379370-cfd7-11ec-aab9-45613af5b2b0","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"cba99b70-60e3-11ef-9415-7de7059d9832","name":"Borda de chocolate","price":10,"visible":false,"raw_visible":true,"availability_status":"SOLD_OUT"}]},{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"c2b44be0-4ffc-11ed-9100-139b8a055a2f","name":"ACRECENTAR NA PIZZA","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"9d816caf-1fa9-4f1c-ac25-452542607164","name":"MAIONESE VERDE","price":1,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"c2b75a30-4ffc-11ed-a9dc-81b33a41e760","name":"CHEDDAR","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2ba0820-4ffc-11ed-bc6c-29a172571786","name":"CATUPIRY","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bbdee0-4ffc-11ed-9f19-ed040f7258e1","name":"OVO","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bddb00-4ffc-11ed-96c6-6dbd60ce39b8","name":"BACON","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bf9780-4ffc-11ed-93a8-db925316713e","name":"CALABRESA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c161b0-4ffc-11ed-803d-87ca177bd3e4","name":"MUSSARELA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c32f30-4ffc-11ed-b76b-0136fc90f4be","name":"PRESUNTO","price":6,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f259f-e87d-418e-ac7e-5663bd9408e5","name":"FRANGO","price":7,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"}]}]},{"id":"dc047580-cb0b-11ec-8496-952224f5844f","name":"Pizza frango com mussarela","description":"Molho de Tomate, Frango desfiado, Mussarela e orégano","visible":true,"variants":[{"id":"dc059620-cb0b-11ec-81e5-c9c0c8eefd77","name":"Grande","price":70,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a33bdce5-813b-405a-8562-26f24c31d360","name":"Médio","price":60,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"a6dd0740-ca81-11ec-9d69-57f5e94077ed","name":"Borda","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"a7448a00-ca81-11ec-9b64-554bf3b00c7b","name":"Borda de cheddar","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a712cb50-ca81-11ec-a978-d3a88cbf4d27","name":"Borda de catupiry","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"0b379370-cfd7-11ec-aab9-45613af5b2b0","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"cba99b70-60e3-11ef-9415-7de7059d9832","name":"Borda de chocolate","price":10,"visible":false,"raw_visible":true,"availability_status":"SOLD_OUT"}]},{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"c2b44be0-4ffc-11ed-9100-139b8a055a2f","name":"ACRECENTAR NA PIZZA","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"9d816caf-1fa9-4f1c-ac25-452542607164","name":"MAIONESE VERDE","price":1,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"c2b75a30-4ffc-11ed-a9dc-81b33a41e760","name":"CHEDDAR","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2ba0820-4ffc-11ed-bc6c-29a172571786","name":"CATUPIRY","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bbdee0-4ffc-11ed-9f19-ed040f7258e1","name":"OVO","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bddb00-4ffc-11ed-96c6-6dbd60ce39b8","name":"BACON","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bf9780-4ffc-11ed-93a8-db925316713e","name":"CALABRESA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c161b0-4ffc-11ed-803d-87ca177bd3e4","name":"MUSSARELA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c32f30-4ffc-11ed-b76b-0136fc90f4be","name":"PRESUNTO","price":6,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f259f-e87d-418e-ac7e-5663bd9408e5","name":"FRANGO","price":7,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"}]}]},{"id":"dd2ca9b0-cb0b-11ec-8409-5b27ce48cde2","name":"Pizza Lombo canadense","description":"Molho de Tomate, Mussarela, Lombo Canadense,Tomate, Milho e Orégano.","visible":true,"variants":[{"id":"dd2dd840-cb0b-11ec-b0e1-09657633637a","name":"Grande  8 fatias","price":60,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"9ec50994-d103-4700-b730-f2449439f105","name":"Média 6 fatias","price":50,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"a6dd0740-ca81-11ec-9d69-57f5e94077ed","name":"Borda","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"a7448a00-ca81-11ec-9b64-554bf3b00c7b","name":"Borda de cheddar","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a712cb50-ca81-11ec-a978-d3a88cbf4d27","name":"Borda de catupiry","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"0b379370-cfd7-11ec-aab9-45613af5b2b0","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"cba99b70-60e3-11ef-9415-7de7059d9832","name":"Borda de chocolate","price":10,"visible":false,"raw_visible":true,"availability_status":"SOLD_OUT"}]},{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"c2b44be0-4ffc-11ed-9100-139b8a055a2f","name":"ACRECENTAR NA PIZZA","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"9d816caf-1fa9-4f1c-ac25-452542607164","name":"MAIONESE VERDE","price":1,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"c2b75a30-4ffc-11ed-a9dc-81b33a41e760","name":"CHEDDAR","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2ba0820-4ffc-11ed-bc6c-29a172571786","name":"CATUPIRY","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bbdee0-4ffc-11ed-9f19-ed040f7258e1","name":"OVO","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bddb00-4ffc-11ed-96c6-6dbd60ce39b8","name":"BACON","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bf9780-4ffc-11ed-93a8-db925316713e","name":"CALABRESA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c161b0-4ffc-11ed-803d-87ca177bd3e4","name":"MUSSARELA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c32f30-4ffc-11ed-b76b-0136fc90f4be","name":"PRESUNTO","price":6,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f259f-e87d-418e-ac7e-5663bd9408e5","name":"FRANGO","price":7,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"}]}]},{"id":"de1c1da0-cb0b-11ec-a829-91a775acc4ca","name":"Pizza 4 Queijos","description":"Molho de Tomate, Mussarela, Catupiry, Cheddar e Orégano","visible":true,"variants":[{"id":"de1d55d0-cb0b-11ec-8ebc-2d45f4a31c36","name":"Grande 8 fatias","price":60,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"9ec50c89-93c5-4020-804a-6b10daee72ad","name":"Média 6 fatias","price":50,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"a6dd0740-ca81-11ec-9d69-57f5e94077ed","name":"Borda","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"a7448a00-ca81-11ec-9b64-554bf3b00c7b","name":"Borda de cheddar","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a712cb50-ca81-11ec-a978-d3a88cbf4d27","name":"Borda de catupiry","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"0b379370-cfd7-11ec-aab9-45613af5b2b0","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"cba99b70-60e3-11ef-9415-7de7059d9832","name":"Borda de chocolate","price":10,"visible":false,"raw_visible":true,"availability_status":"SOLD_OUT"}]},{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"c2b44be0-4ffc-11ed-9100-139b8a055a2f","name":"ACRECENTAR NA PIZZA","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"9d816caf-1fa9-4f1c-ac25-452542607164","name":"MAIONESE VERDE","price":1,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"c2b75a30-4ffc-11ed-a9dc-81b33a41e760","name":"CHEDDAR","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2ba0820-4ffc-11ed-bc6c-29a172571786","name":"CATUPIRY","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bbdee0-4ffc-11ed-9f19-ed040f7258e1","name":"OVO","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bddb00-4ffc-11ed-96c6-6dbd60ce39b8","name":"BACON","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bf9780-4ffc-11ed-93a8-db925316713e","name":"CALABRESA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c161b0-4ffc-11ed-803d-87ca177bd3e4","name":"MUSSARELA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c32f30-4ffc-11ed-b76b-0136fc90f4be","name":"PRESUNTO","price":6,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f259f-e87d-418e-ac7e-5663bd9408e5","name":"FRANGO","price":7,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"}]}]},{"id":"df2e4920-cb0b-11ec-a1ba-7d564fc2a4b0","name":"Pizza Portuguesa","description":"Molho de Tomate, Mussarela, Presunto, Ovo, Pimentão, Tomate, e Orégano.","visible":true,"variants":[{"id":"df2f5e60-cb0b-11ec-92e8-99e43624abb6","name":"","price":0,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"870c5070-ca86-11ec-9ad2-471b69824f68","name":"Escolha o tamanho","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"874142f0-ca86-11ec-8665-f14e6f6d124d","name":"*Grande* 8 fatias","price":60,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"8774c560-ca86-11ec-927b-b37b73858573","name":"*Media* 6 fatias","price":50,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a8027ba0-ca86-11ec-9589-e5bac2739061","name":"Gigante","price":40,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"a6dd0740-ca81-11ec-9d69-57f5e94077ed","name":"Borda","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"a7448a00-ca81-11ec-9b64-554bf3b00c7b","name":"Borda de cheddar","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a712cb50-ca81-11ec-a978-d3a88cbf4d27","name":"Borda de catupiry","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"0b379370-cfd7-11ec-aab9-45613af5b2b0","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"cba99b70-60e3-11ef-9415-7de7059d9832","name":"Borda de chocolate","price":10,"visible":false,"raw_visible":true,"availability_status":"SOLD_OUT"}]},{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"c2b44be0-4ffc-11ed-9100-139b8a055a2f","name":"ACRECENTAR NA PIZZA","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"9d816caf-1fa9-4f1c-ac25-452542607164","name":"MAIONESE VERDE","price":1,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"c2b75a30-4ffc-11ed-a9dc-81b33a41e760","name":"CHEDDAR","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2ba0820-4ffc-11ed-bc6c-29a172571786","name":"CATUPIRY","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bbdee0-4ffc-11ed-9f19-ed040f7258e1","name":"OVO","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bddb00-4ffc-11ed-96c6-6dbd60ce39b8","name":"BACON","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bf9780-4ffc-11ed-93a8-db925316713e","name":"CALABRESA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c161b0-4ffc-11ed-803d-87ca177bd3e4","name":"MUSSARELA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c32f30-4ffc-11ed-b76b-0136fc90f4be","name":"PRESUNTO","price":6,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f259f-e87d-418e-ac7e-5663bd9408e5","name":"FRANGO","price":7,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"}]}]},{"id":"e078a0c0-cb0b-11ec-a39d-cbda870ac341","name":"Pizza Napolitana","description":"Molho de Tomate, Mussarela, Presunto, milho e Orégano.","visible":true,"variants":[{"id":"e079cc40-cb0b-11ec-8178-991df6be169b","name":"","price":0,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"870c5070-ca86-11ec-9ad2-471b69824f68","name":"Escolha o tamanho","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"874142f0-ca86-11ec-8665-f14e6f6d124d","name":"*Grande* 8 fatias","price":60,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"8774c560-ca86-11ec-927b-b37b73858573","name":"*Media* 6 fatias","price":50,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a8027ba0-ca86-11ec-9589-e5bac2739061","name":"Gigante","price":40,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"a6dd0740-ca81-11ec-9d69-57f5e94077ed","name":"Borda","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"a7448a00-ca81-11ec-9b64-554bf3b00c7b","name":"Borda de cheddar","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a712cb50-ca81-11ec-a978-d3a88cbf4d27","name":"Borda de catupiry","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"0b379370-cfd7-11ec-aab9-45613af5b2b0","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"cba99b70-60e3-11ef-9415-7de7059d9832","name":"Borda de chocolate","price":10,"visible":false,"raw_visible":true,"availability_status":"SOLD_OUT"}]},{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"c2b44be0-4ffc-11ed-9100-139b8a055a2f","name":"ACRECENTAR NA PIZZA","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"9d816caf-1fa9-4f1c-ac25-452542607164","name":"MAIONESE VERDE","price":1,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"c2b75a30-4ffc-11ed-a9dc-81b33a41e760","name":"CHEDDAR","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2ba0820-4ffc-11ed-bc6c-29a172571786","name":"CATUPIRY","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bbdee0-4ffc-11ed-9f19-ed040f7258e1","name":"OVO","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bddb00-4ffc-11ed-96c6-6dbd60ce39b8","name":"BACON","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bf9780-4ffc-11ed-93a8-db925316713e","name":"CALABRESA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c161b0-4ffc-11ed-803d-87ca177bd3e4","name":"MUSSARELA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c32f30-4ffc-11ed-b76b-0136fc90f4be","name":"PRESUNTO","price":6,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f259f-e87d-418e-ac7e-5663bd9408e5","name":"FRANGO","price":7,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"}]}]},{"id":"297d71d0-facd-11ec-898f-8725d35722a9","name":"Pizza Frango com cheddar","description":"Molho de Tomate, Frango Desfiado, Milho, Cheddar e Orégano.","visible":true,"variants":[{"id":"297e8830-facd-11ec-a8ec-0f52c4ab3dd0","name":"Grande 8 fatias","price":70,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"9ec50fd6-0f92-4940-bd78-f8614d00b6be","name":"Média 6 fatias","price":60,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"a6dd0740-ca81-11ec-9d69-57f5e94077ed","name":"Borda","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"a7448a00-ca81-11ec-9b64-554bf3b00c7b","name":"Borda de cheddar","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a712cb50-ca81-11ec-a978-d3a88cbf4d27","name":"Borda de catupiry","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"0b379370-cfd7-11ec-aab9-45613af5b2b0","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"cba99b70-60e3-11ef-9415-7de7059d9832","name":"Borda de chocolate","price":10,"visible":false,"raw_visible":true,"availability_status":"SOLD_OUT"}]},{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"c2b44be0-4ffc-11ed-9100-139b8a055a2f","name":"ACRECENTAR NA PIZZA","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"9d816caf-1fa9-4f1c-ac25-452542607164","name":"MAIONESE VERDE","price":1,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"c2b75a30-4ffc-11ed-a9dc-81b33a41e760","name":"CHEDDAR","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2ba0820-4ffc-11ed-bc6c-29a172571786","name":"CATUPIRY","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bbdee0-4ffc-11ed-9f19-ed040f7258e1","name":"OVO","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bddb00-4ffc-11ed-96c6-6dbd60ce39b8","name":"BACON","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bf9780-4ffc-11ed-93a8-db925316713e","name":"CALABRESA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c161b0-4ffc-11ed-803d-87ca177bd3e4","name":"MUSSARELA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c32f30-4ffc-11ed-b76b-0136fc90f4be","name":"PRESUNTO","price":6,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f259f-e87d-418e-ac7e-5663bd9408e5","name":"FRANGO","price":7,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"}]}]},{"id":"fa799f60-615a-11ef-9016-8f770db74415","name":"Nutella","description":"Creme de leite, leite condensado, chocolate ao leite","visible":true,"variants":[{"id":"fa7b7280-615a-11ef-be6a-752b04acd651","name":"Pizza Grande 8 Fatias","price":60,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"7ff2d9a0-66e1-11ef-80e6-0b3aa50709e1","name":"Pizza Média 6 Fatias","price":50,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"af57a0a0-66e1-11ef-9d26-516379b460cd","name":"Pizza pequena 4 Fatias","price":30,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"f559f6e0-6162-11ef-ac81-11770d2e9b01","name":"Borda Pizza Doce","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"f55c5140-6162-11ef-a44f-e9b6e91f8579","name":"Borda de chocolate branco","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f55dda50-6162-11ef-aad4-1934d4e876d1","name":"Borda de chocolate c/ avelã","price":8,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"f55f9200-6162-11ef-8b96-cdc34adc0387","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f5611600-6162-11ef-8d56-a7892a2ff0c1","name":"Borda de chocolate","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"}]}]},{"id":"e368e240-6160-11ef-a5fd-7b7ac4371dc9","name":"Brigadeiro","description":"Creme de leite, Leite condensado, chocolate ao leite, granulado","visible":true,"variants":[{"id":"e3696320-6160-11ef-b626-478f8e077f3d","name":"","price":0,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"22cef620-66e0-11ef-b18e-812772f38a82","name":"Escolha o tamanho da Pizza doce","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"22d15f60-66e0-11ef-9039-edbb2308ef70","name":"*Grande* 8 fatias","price":60,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"22d2f5c0-66e0-11ef-9af9-dd447f45b8e9","name":"*Media* 6 fatias","price":50,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"22d41d20-66e0-11ef-90d6-ddc143b76877","name":"*Pequena* 4 fatias","price":30,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"f559f6e0-6162-11ef-ac81-11770d2e9b01","name":"Borda Pizza Doce","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"f55c5140-6162-11ef-a44f-e9b6e91f8579","name":"Borda de chocolate branco","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f55dda50-6162-11ef-aad4-1934d4e876d1","name":"Borda de chocolate c/ avelã","price":8,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"f55f9200-6162-11ef-8b96-cdc34adc0387","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f5611600-6162-11ef-8d56-a7892a2ff0c1","name":"Borda de chocolate","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"}]},{"id":"a6c9a530-6712-11ef-b864-2d78aac9569f","name":"Adicional grátis","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"a7743de0-6712-11ef-ba56-719b9ba14498","name":"Morango 🍓","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a7ee8cf0-6712-11ef-8560-8b349ee7e871","name":"Uva 🍇","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"c3436500-6712-11ef-88ce-2b80ceed1b7d","name":"M&M","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"}]}]},{"id":"0ba6f6a0-6161-11ef-9b66-d709533ea8f6","name":"Mesclado","description":"Creme de leite,  chocolate com avelã e chocolate branco.","visible":true,"variants":[{"id":"a12ee13c-6803-4ed2-b7d6-b50453377b10","name":"","price":0,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"22cef620-66e0-11ef-b18e-812772f38a82","name":"Escolha o tamanho da Pizza doce","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"22d15f60-66e0-11ef-9039-edbb2308ef70","name":"*Grande* 8 fatias","price":60,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"22d2f5c0-66e0-11ef-9af9-dd447f45b8e9","name":"*Media* 6 fatias","price":50,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"22d41d20-66e0-11ef-90d6-ddc143b76877","name":"*Pequena* 4 fatias","price":30,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"f559f6e0-6162-11ef-ac81-11770d2e9b01","name":"Borda Pizza Doce","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"f55c5140-6162-11ef-a44f-e9b6e91f8579","name":"Borda de chocolate branco","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f55dda50-6162-11ef-aad4-1934d4e876d1","name":"Borda de chocolate c/ avelã","price":8,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"f55f9200-6162-11ef-8b96-cdc34adc0387","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f5611600-6162-11ef-8d56-a7892a2ff0c1","name":"Borda de chocolate","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"}]},{"id":"a6c9a530-6712-11ef-b864-2d78aac9569f","name":"Adicional grátis","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"a7743de0-6712-11ef-ba56-719b9ba14498","name":"Morango 🍓","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a7ee8cf0-6712-11ef-8560-8b349ee7e871","name":"Uva 🍇","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"c3436500-6712-11ef-88ce-2b80ceed1b7d","name":"M&M","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"}]}]},{"id":"9ec345f0-82d2-46d5-bf12-ecf083d5c728","name":"Banana nevada","description":"Mussarela,banana e chocolate branco","visible":true,"variants":[{"id":"9ec345f0-84ef-4769-a246-de044f09fefe","name":"","price":0,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"22cef620-66e0-11ef-b18e-812772f38a82","name":"Escolha o tamanho da Pizza doce","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"22d15f60-66e0-11ef-9039-edbb2308ef70","name":"*Grande* 8 fatias","price":60,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"22d2f5c0-66e0-11ef-9af9-dd447f45b8e9","name":"*Media* 6 fatias","price":50,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"22d41d20-66e0-11ef-90d6-ddc143b76877","name":"*Pequena* 4 fatias","price":30,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"f559f6e0-6162-11ef-ac81-11770d2e9b01","name":"Borda Pizza Doce","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"f55c5140-6162-11ef-a44f-e9b6e91f8579","name":"Borda de chocolate branco","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f55dda50-6162-11ef-aad4-1934d4e876d1","name":"Borda de chocolate c/ avelã","price":8,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"f55f9200-6162-11ef-8b96-cdc34adc0387","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f5611600-6162-11ef-8d56-a7892a2ff0c1","name":"Borda de chocolate","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"}]}]},{"id":"9f6bf6c2-7ce5-4be6-a7b4-d4ff9e6906ef","name":"Chocolate com ovomaltine","description":"Creme de chocolate com ovomaltine e morango","visible":true,"variants":[{"id":"9f6bf6c2-807a-4249-abc7-3795219a1567","name":"GRANDE 8 Fatias","price":60,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"9f6bf7c8-189f-481c-a7d6-4aacde7a0c8f","name":"MÉDIA 6 Fatias","price":50,"stock":0,"manual_available":false,"availability_status":"SOLD_OUT","visible":false},{"id":"a1ea035d-1ec0-43e1-9428-d58f50842314","name":"PEQUENA 4 FATIAS","price":30,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"f559f6e0-6162-11ef-ac81-11770d2e9b01","name":"Borda Pizza Doce","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"f55c5140-6162-11ef-a44f-e9b6e91f8579","name":"Borda de chocolate branco","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f55dda50-6162-11ef-aad4-1934d4e876d1","name":"Borda de chocolate c/ avelã","price":8,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"f55f9200-6162-11ef-8b96-cdc34adc0387","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f5611600-6162-11ef-8d56-a7892a2ff0c1","name":"Borda de chocolate","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"}]}]},{"id":"9fc4883b-47cc-4263-a435-4f001f646e0d","name":"Ninho","description":"Chocolate branco, ninho","visible":true,"variants":[{"id":"9fc48891-c3fa-4118-8868-51c4e662570e","name":"Grande 8 fatias","price":60,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"9fc4883b-4aad-428f-8a37-6737e38d2b61","name":"Média 6 fatias","price":50,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a1ea03c0-443a-42a3-9e29-c11767205d8f","name":"PEQUENA 4 FATIAS","price":30,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]}]},{"id":"9ac2ea50-cde8-11ec-932d-177bc06c7899","name":"Pizza 2 Sabor🍕🍕","slug":"pizza-2-sabor","visible":true,"products":[{"id":"9b066b40-cde8-11ec-9682-7553ffeccc08","name":"Pizza 2 Sabores","description":"Monte seu sabor de pizza meio a meio ....","visible":true,"variants":[{"id":"9b088300-cde8-11ec-8df9-0bb16e028187","name":"","price":0,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"23bbb160-5d99-11ef-a686-c3920c7b38a8","name":"Escolha o tamanho da Pizza","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"23bdbce0-5d99-11ef-850b-e9f75b1c27c2","name":"*Grande* 8 fatias","price":60,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"23beffa0-5d99-11ef-b7c2-6fab938e4873","name":"*Media* 6 fatias","price":50,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"23c05670-5d99-11ef-b1d3-592dd4262e8e","name":"Gigante","price":40,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"f0e9c7e0-0936-11ed-a6f7-c96d853c037f","name":"Escolha 2 sabor de Pizza","required":true,"min_modifiers":2,"max_modifiers":2,"visible":true,"modifiers":[{"id":"9ff8b896-efd3-49dd-a420-45f2d0b65f32","name":"Strogonoff de Frango","price":20,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f0edf240-0936-11ed-afa6-8939abc1f6e8","name":"*Meia Napolitana*","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f0ec1380-0936-11ed-8580-bdc1eb9b56f2","name":"*Meia Calabresa*","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f0f255a0-0936-11ed-b5a9-d572f3d66293","name":"*Meia Moda da casa*","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f0f00240-0936-11ed-9de6-9b3e1dcbb3a8","name":"*Meia Portuguesa*","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f0f46c60-0936-11ed-8323-2381949db1e6","name":"*Meia Bacon*","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f0f68b20-0936-11ed-bba3-51c47687ace6","name":"*Meia Frango Com Catupiry*","price":5,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f0fcc3a0-0936-11ed-9270-236fbd9a21b8","name":"*Meia Lombo Canadense*","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f0fe2d90-0936-11ed-bacd-2ffc18866250","name":"*Meia Frango com Cheddar*","price":5,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f0f89fc0-0936-11ed-bf87-410d4e781b15","name":"*Meia Frango Com Mussarela*","price":5,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"f0facab0-0936-11ed-b2fa-d1fce4c52a8c","name":"*Meia 4 Queijo*","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"0db6f4a0-617b-11ef-9279-d34dbc7b3800","name":"Meia banana Nevada","price":5,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"111040e0-617b-11ef-a309-9fd532543292","name":"Meia mesclado Chocolate c/ Chocolate Branco","price":5,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"0f4d46f0-617b-11ef-a91f-d19d0665c3ec","name":"Meia Brigadeiro","price":5,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"12342300-617b-11ef-8862-bff13cb387c6","name":"Meia Nutella com M&M","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f6bf950-65aa-4e5b-b6c1-ec3d4b22fd4b","name":"Chocolate com ovomaltine","price":5,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9fc488f1-4291-4675-8c99-f9ca8560d0fa","name":"Ninho","price":5,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"}]},{"id":"a6dd0740-ca81-11ec-9d69-57f5e94077ed","name":"Borda","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"a7448a00-ca81-11ec-9b64-554bf3b00c7b","name":"Borda de cheddar","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"a712cb50-ca81-11ec-a978-d3a88cbf4d27","name":"Borda de catupiry","price":10,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"0b379370-cfd7-11ec-aab9-45613af5b2b0","name":"Sem Borda","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"cba99b70-60e3-11ef-9415-7de7059d9832","name":"Borda de chocolate","price":10,"visible":false,"raw_visible":true,"availability_status":"SOLD_OUT"}]},{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"c2b44be0-4ffc-11ed-9100-139b8a055a2f","name":"ACRECENTAR NA PIZZA","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"9d816caf-1fa9-4f1c-ac25-452542607164","name":"MAIONESE VERDE","price":1,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"},{"id":"c2b75a30-4ffc-11ed-a9dc-81b33a41e760","name":"CHEDDAR","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2ba0820-4ffc-11ed-bc6c-29a172571786","name":"CATUPIRY","price":8,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bbdee0-4ffc-11ed-9f19-ed040f7258e1","name":"OVO","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bddb00-4ffc-11ed-96c6-6dbd60ce39b8","name":"BACON","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2bf9780-4ffc-11ed-93a8-db925316713e","name":"CALABRESA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c161b0-4ffc-11ed-803d-87ca177bd3e4","name":"MUSSARELA","price":7,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"c2c32f30-4ffc-11ed-b76b-0136fc90f4be","name":"PRESUNTO","price":6,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f259f-e87d-418e-ac7e-5663bd9408e5","name":"FRANGO","price":7,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"}]}]}]},{"id":"51ec6df0-ca88-11ec-8a69-fdc9dd2dd728","name":"Hambúrguer tradicional 🍔","slug":"hamburguer-tradicional","visible":true,"products":[{"id":"329d17f0-cbf3-11ec-addf-a7670e9ac64c","name":"Hamburguer Simples","description":"(Pão, Bife, Salada, Milho e Batata )","visible":true,"variants":[{"id":"329eff80-cbf3-11ec-8dbc-dde0751559e2","name":"","price":10,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"d9cd5b30-4033-11ed-b230-4b75ab1a6d95","name":"ACRECENTAR NO LANCHE","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"da09bb10-4033-11ed-8510-61639fa30e2b","name":"CHEDDAR","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"da414690-4033-11ed-852f-ff637d22639e","name":"CATUPIRY","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"2296d0f0-4034-11ed-947e-e30cb9c7d35a","name":"OVO","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"2ca11000-4034-11ed-ad10-1da3238453af","name":"BACON","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"30540650-4034-11ed-ad35-4154993b2015","name":"CALABRESA","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"39041b60-4034-11ed-bdba-e5d71a472afd","name":"MUSSARELA","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"3f08b9c0-4034-11ed-b293-d3349a7ebf01","name":"PRESUNTO","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9b6690b0-b398-11ed-9abf-3f24db6440da","name":"BIFE","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"78db5670-b54c-11ed-905a-697fd3908c26","name":"BANANA","price":2.5,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]}]},{"id":"4ead7430-cbfb-11ec-b39b-d5f14ad51da1","name":"X-Salada","description":"(Pão, Bife, Queijo, Batata, Milho, Salada Em Dobro )","visible":true,"variants":[{"id":"4eafadc0-cbfb-11ec-bc52-01fc72e0b924","name":"","price":16,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"d9cd5b30-4033-11ed-b230-4b75ab1a6d95","name":"ACRECENTAR NO LANCHE","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"da09bb10-4033-11ed-8510-61639fa30e2b","name":"CHEDDAR","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"da414690-4033-11ed-852f-ff637d22639e","name":"CATUPIRY","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"2296d0f0-4034-11ed-947e-e30cb9c7d35a","name":"OVO","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"2ca11000-4034-11ed-ad10-1da3238453af","name":"BACON","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"30540650-4034-11ed-ad35-4154993b2015","name":"CALABRESA","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"39041b60-4034-11ed-bdba-e5d71a472afd","name":"MUSSARELA","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"3f08b9c0-4034-11ed-b293-d3349a7ebf01","name":"PRESUNTO","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9b6690b0-b398-11ed-9abf-3f24db6440da","name":"BIFE","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"78db5670-b54c-11ed-905a-697fd3908c26","name":"BANANA","price":2.5,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]}]},{"id":"432814d0-cbfb-11ec-bbeb-8f3335948848","name":"X-Calabresa","description":"(Pão, Bife, Mussarela, Presunto, Calabresa, Batata, Milho, Salada)","visible":true,"variants":[{"id":"4329cf30-cbfb-11ec-a3bc-23190925e980","name":"","price":20,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"d9cd5b30-4033-11ed-b230-4b75ab1a6d95","name":"ACRECENTAR NO LANCHE","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"da09bb10-4033-11ed-8510-61639fa30e2b","name":"CHEDDAR","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"da414690-4033-11ed-852f-ff637d22639e","name":"CATUPIRY","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"2296d0f0-4034-11ed-947e-e30cb9c7d35a","name":"OVO","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"2ca11000-4034-11ed-ad10-1da3238453af","name":"BACON","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"30540650-4034-11ed-ad35-4154993b2015","name":"CALABRESA","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"39041b60-4034-11ed-bdba-e5d71a472afd","name":"MUSSARELA","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"3f08b9c0-4034-11ed-b293-d3349a7ebf01","name":"PRESUNTO","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9b6690b0-b398-11ed-9abf-3f24db6440da","name":"BIFE","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"78db5670-b54c-11ed-905a-697fd3908c26","name":"BANANA","price":2.5,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]}]},{"id":"52286fe0-ca88-11ec-bc0b-e197907f9ca9","name":"X-Bacon","description":"(Pão, Bife, Queijo, Presunto, Bacon, Batata, Milho, Salada  e Molho especial)","visible":true,"variants":[{"id":"52299ea0-ca88-11ec-95b5-cf38bd42aaa2","name":"","price":20,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"d9cd5b30-4033-11ed-b230-4b75ab1a6d95","name":"ACRECENTAR NO LANCHE","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"da09bb10-4033-11ed-8510-61639fa30e2b","name":"CHEDDAR","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"da414690-4033-11ed-852f-ff637d22639e","name":"CATUPIRY","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"2296d0f0-4034-11ed-947e-e30cb9c7d35a","name":"OVO","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"2ca11000-4034-11ed-ad10-1da3238453af","name":"BACON","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"30540650-4034-11ed-ad35-4154993b2015","name":"CALABRESA","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"39041b60-4034-11ed-bdba-e5d71a472afd","name":"MUSSARELA","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"3f08b9c0-4034-11ed-b293-d3349a7ebf01","name":"PRESUNTO","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9b6690b0-b398-11ed-9abf-3f24db6440da","name":"BIFE","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"78db5670-b54c-11ed-905a-697fd3908c26","name":"BANANA","price":2.5,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]}]},{"id":"5806a630-ca88-11ec-9d98-67073d52d5cf","name":"X-Tudo","description":"(Pão, 2 Bife, Mussarela, Presunto, Calabresa, Ovo, Bacon, Batata, Milho, Salada e Molho especial)","visible":true,"variants":[{"id":"5807cf60-ca88-11ec-be8a-9723771bbcd7","name":"","price":25,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"d9cd5b30-4033-11ed-b230-4b75ab1a6d95","name":"ACRECENTAR NO LANCHE","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"da09bb10-4033-11ed-8510-61639fa30e2b","name":"CHEDDAR","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"da414690-4033-11ed-852f-ff637d22639e","name":"CATUPIRY","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"2296d0f0-4034-11ed-947e-e30cb9c7d35a","name":"OVO","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"2ca11000-4034-11ed-ad10-1da3238453af","name":"BACON","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"30540650-4034-11ed-ad35-4154993b2015","name":"CALABRESA","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"39041b60-4034-11ed-bdba-e5d71a472afd","name":"MUSSARELA","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"3f08b9c0-4034-11ed-b293-d3349a7ebf01","name":"PRESUNTO","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9b6690b0-b398-11ed-9abf-3f24db6440da","name":"BIFE","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"78db5670-b54c-11ed-905a-697fd3908c26","name":"BANANA","price":2.5,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]}]},{"id":"2519c780-cbf3-11ec-bb95-8f50f623dab5","name":"X-Tonelada","description":"(Pão, 3 Bife, Mussarela, Presunto, Calabresa, Bacon, 2 Ovo Batata, Milho, Salada e Molho especial)","visible":true,"variants":[{"id":"251b8290-cbf3-11ec-89c2-2b33ed249390","name":"","price":35,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]},{"id":"d9cd5b30-4033-11ed-b230-4b75ab1a6d95","name":"ACRECENTAR NO LANCHE","required":false,"min_modifiers":1,"max_modifiers":10,"visible":true,"modifiers":[{"id":"da09bb10-4033-11ed-8510-61639fa30e2b","name":"CHEDDAR","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"da414690-4033-11ed-852f-ff637d22639e","name":"CATUPIRY","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"2296d0f0-4034-11ed-947e-e30cb9c7d35a","name":"OVO","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"2ca11000-4034-11ed-ad10-1da3238453af","name":"BACON","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"30540650-4034-11ed-ad35-4154993b2015","name":"CALABRESA","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"39041b60-4034-11ed-bdba-e5d71a472afd","name":"MUSSARELA","price":4,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"3f08b9c0-4034-11ed-b293-d3349a7ebf01","name":"PRESUNTO","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9b6690b0-b398-11ed-9abf-3f24db6440da","name":"BIFE","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"78db5670-b54c-11ed-905a-697fd3908c26","name":"BANANA","price":2.5,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]}]}]},{"id":"a1bcffcd-9d39-4365-bde8-0ad762c11154","name":"HAMBÚRGUER ARTESANAL 🍔","slug":"hamburguer-artesanal","visible":true,"products":[{"id":"a1bcffce-3a4b-44d1-bf38-37d8d39b86f8","name":"Kids","description":"PÃO, BIFE ARTESANAL 130GR, 1 FATIA DE MUSSARELA, MAIONESE TEMPERADA E BATATINHA FRITA.","visible":true,"variants":[{"id":"a1bcffce-3ceb-47bc-86c0-3bdfec10d154","name":"","price":30,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]}]},{"id":"a1bd00d9-1021-4ce9-80f7-6626987910e6","name":"Clássico Burguer","description":"PÃO, BIFE ARTESANAL 130gr, 2 CHEDDAR, MOLHO DO CHEFF E BARBERCUE","visible":true,"variants":[{"id":"a1bd00d9-125c-4511-a4f6-792765e469ab","name":"","price":30,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]}]},{"id":"a1bd00da-93cb-4c93-9b00-6c2754d351d9","name":"Bacon Burguer","description":"PÃO, BIFE ARTESANAL130 G, CHEDDAR, 2 FATIAS DE BACON, MAIONESE GRILL E BARBERCUE","visible":true,"variants":[{"id":"a1bd00da-95bc-4414-b641-220bf0506567","name":"","price":40,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]}]},{"id":"a1bd00dc-1e26-40e6-b793-a12627dacdd9","name":"Ki Brutos","description":"PÃO, BIFE ARTESANAL 130G,\n\nOVO, BACON, MUSSARELA,\n\n1 FATIA DE CHEDDER,\n\nMAIONESE GRILL E BARBERCUE","visible":true,"variants":[{"id":"a1bd00dc-207a-48f3-bc10-fad3ce678689","name":"","price":40,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]}]},{"id":"a1bd00dd-af6c-4681-af92-7c9d1a2dc441","name":"KI Delícia Burguer","description":"PÃO, 2 BIFE ARTESANAL 130G, 4 FATIAS DE BACON, 4 FATIAS DE CHEDDAR, CEBOLA ROXA, MAIONESE\n\nGRILL E BARBERCUE","visible":true,"variants":[{"id":"a1bd00dd-b19d-4c76-bd2b-1170c74898eb","name":"","price":45,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"9d7f1f2a-f0d4-4d4d-aece-33d095b03376","name":"Molhos","required":true,"min_modifiers":1,"max_modifiers":13,"visible":true,"modifiers":[{"id":"9d8d6dcd-c0a1-4aac-b40f-7fbf7d700650","name":"Não gosto de molho","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2e-97cb-4634-96ac-002245aae66e","name":"Maionese comum","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1f2b-a0ee-4fbe-a411-67d591987bd0","name":"Catchup","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9d7f1fad-4ffa-4f8a-a3f7-82967b925613","name":"Maionese de alho","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9efb6613-614d-4691-8de0-5e5e6a0f2019","name":"Maionese de churrasco","price":3,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"9f098ffb-58d6-49fb-a17f-498c6b0cbda5","name":"Molho Rose","price":3,"visible":false,"raw_visible":false,"availability_status":"AVAILABLE"},{"id":"a2a70ffb-21d0-4127-ba82-5e3507eb82bd","name":"Escolha o termo carne","price":0,"visible":false,"raw_visible":false,"availability_status":"SOLD_OUT"}]}]}]},{"id":"5b269530-cd98-11ec-8089-3f1a10dded2d","name":"Porções🍟w","slug":"porcoesw","visible":true,"products":[{"id":"5b663ac0-cd98-11ec-8416-7fba8979c95d","name":"FRISTAS SIMPLES","description":"","visible":true,"variants":[{"id":"5b67bb60-cd98-11ec-bc44-f5aa69c434ec","name":"Meia 250g","price":20,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a1bf7e49-395b-4aa8-b918-f22061aee60c","name":"Completa 500g","price":25,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"0a447a60-cd99-11ec-998f-8b3bc1181785","name":"Fritas(400gramas) Com Queijo","description":"Você escolhe qual Tipo de Queijo vai querer Mussarela)","visible":true,"variants":[{"id":"c46d5880-cd9c-11ec-8b8a-fb12088e898e","name":"","price":30,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"fb141300-cd9b-11ec-920f-53bc3feacf57","name":"FRITAS COM CHEDDER E BACON","description":"Tem opção de adicionais.... Fique avontade !!!","visible":true,"variants":[{"id":"fb15c0b0-cd9b-11ec-b465-bb738a7a0381","name":"","price":42,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[{"id":"4af464e0-cd9c-11ec-b37f-11f17a84abb1","name":"Escolha qual Queijo você quer na sua Batata:","required":true,"min_modifiers":1,"max_modifiers":1,"visible":true,"modifiers":[{"id":"4b33adf0-cd9c-11ec-8d11-a9f6e360425b","name":"Cheddar","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"4b6947c0-cd9c-11ec-8f61-b106a6795e72","name":"Catupiry","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"},{"id":"7448a920-cd9c-11ec-9d2d-af2bc14d74d5","name":"Mussarela","price":0,"visible":true,"raw_visible":true,"availability_status":"AVAILABLE"}]}]},{"id":"a0a1b37d-7bbc-4f5d-a352-73daf8fc11c0","name":"File de tilápia com fritas","description":"500 grama de tilápia e 400 grama de batata fritas","visible":true,"variants":[{"id":"a0a1b37d-7ec5-43c2-8b5f-8f728a6c0f17","name":"","price":85,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"a1bf806a-e1ec-4c00-ac78-95cb03460351","name":"CONTRA FILE COM FRITAS","description":"500 DE CONTRA FILE E 400 DE BATATA","visible":true,"variants":[{"id":"a1bf806a-e475-4ec8-a476-c3e9359596e0","name":"","price":90,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"a1bf8150-11c1-4c8f-886f-6ed45a19f476","name":"CONTRA FILE","description":"500 GRAMA","visible":true,"variants":[{"id":"a1bf8150-12c1-41ea-ae33-4da0b22e77c1","name":"","price":70,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]}]},{"id":"67733370-ca88-11ec-8b79-ffaedc324d76","name":"Bebida🍸🍹","slug":"bebida","visible":true,"products":[{"id":"a9a0bba0-cc02-11ec-9d9d-6d2cae0527b5","name":"Coca-Cola 2LTs","description":"","visible":true,"variants":[{"id":"a9a26c90-cc02-11ec-8ff5-038d509d650d","name":"","price":18,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"aae75990-f951-11ec-9b07-77d1c3eaf203","name":"Guarana 2LTs","description":"","visible":true,"variants":[{"id":"aae988d0-f951-11ec-96e5-37d60dc59f04","name":"","price":16,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"1134b3e0-cc04-11ec-b09c-9d5f2c4402b8","name":"Coca cola lata 350ml","description":"","visible":true,"variants":[{"id":"113669c0-cc04-11ec-ba7c-4fab3ae0d749","name":"","price":7,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"23b7d8b0-7681-11ed-a913-5799f84088f7","name":"Coca Cola Lata zero","description":"LATA 350ml","visible":true,"variants":[{"id":"23b856e0-7681-11ed-8179-0f3d8f8f39fd","name":"","price":7,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"4f1858f0-c207-11ee-bb57-29d3a7c04a38","name":"H2O limão 500 ml","description":"","visible":true,"variants":[{"id":"4f1ac4d0-c207-11ee-b7a8-7d486fe91af5","name":"","price":7,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"9db8d0ed-eb53-4430-8198-1fd53676dfdd","name":"SUCO NATUARAL LARANJA","description":"","visible":true,"variants":[{"id":"9db8d0ed-ef95-4fd6-a66e-75c2f43021a9","name":"COPO 500 ML","price":10,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a1bf84a6-2f7f-4144-b455-56f9163aa12c","name":"JARRA 1,5 LT","price":30,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"d0265ed0-774c-11ef-a1ad-6960ff5d9ce2","name":"Suco 1litro","description":"","visible":true,"variants":[{"id":"d0272a30-774c-11ef-9cf9-67bff9863c28","name":"Maracujá","price":10,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a158b264-6365-458a-86c0-f920988f3b4a","name":"Uva","price":10,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a158b295-e5c8-4794-aae0-bcc05badb991","name":"Goiaba","price":10,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a158b2b1-ee66-4ab2-aa96-22721b268ac3","name":"Pêssego","price":10,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"ce757cf0-774c-11ef-bd6d-ff25839894af","name":"ENERGETICO RED BULL","description":"330 ML","visible":true,"variants":[{"id":"ce77bbd0-774c-11ef-beee-0dd32e905d6a","name":"","price":15,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"9e8af3d9-dc54-4d96-91b7-1b490fb22d66","name":"MOSTER","description":"","visible":true,"variants":[{"id":"9e8af3d9-e0f7-404c-9d07-b46fceea61f6","name":"","price":14,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"a1bf826c-1dfd-485e-901d-8579f98c4be5","name":"HEINEK 330ml","description":"","visible":true,"variants":[{"id":"a1bf826c-2051-4220-b9de-46ffa74bc096","name":"","price":12,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"a1bf826d-8240-41e3-b050-7d158a8c9886","name":"CORONITA 210ML","description":"","visible":true,"variants":[{"id":"a1bf826d-8334-4b61-bca9-ea45ca5ef8a9","name":"","price":12,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"a339e5b9-c4b9-46d5-a48e-1e5084e6c433","name":"Cabaré ice","description":"","visible":true,"variants":[{"id":"a339e5b9-c6c8-4e4f-860d-545925fcbfca","name":"Limão","price":12,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a339e63c-0f81-4bae-8aea-bbc8cfe50121","name":"Frutas vermelhas","price":12,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a339e666-b6e3-4b38-ad5f-c7f03e71e513","name":"Frutas amarelas","price":12,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"a339e70b-49c2-4065-96c4-bea80fd56a2a","name":"Beats","description":"","visible":true,"variants":[{"id":"a339e70b-4c27-45dc-a3d3-5c894c2206a7","name":"","price":12,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"a339f3c7-4a6c-4428-805d-a080741c049c","name":"Água com gás","description":"","visible":true,"variants":[{"id":"a339f3c7-4bc2-4610-a763-56fc788c50b2","name":"","price":4,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]}]},{"id":"a3380fc9-d2fd-47a1-81c5-1881ba67556d","name":"Chocolates e chiclets","slug":"chocolates-e-chiclets","visible":true,"products":[{"id":"a3380fca-9f73-4d9a-beda-298fd5725371","name":"Lacta","description":"","visible":true,"variants":[{"id":"a3380fca-a1dd-4338-bf43-446bd500c23f","name":"Diamante negro","price":7,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a338102b-25b0-40b1-906a-4023b76cc58b","name":"Branco","price":7,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a338104f-99b8-4801-86f0-e7406cf9de77","name":"Chocolate","price":7,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"a3380c4c-ebfd-4995-bc82-a8441b27c1f1","name":"Snickers branco","description":"","visible":true,"variants":[{"id":"a3380c4c-ef5a-4320-83a4-22cf714a8759","name":"","price":7,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"a3380f29-f7b5-41a9-98a4-0eb2196361e5","name":"Suflair","description":"","visible":true,"variants":[{"id":"a3380f29-f9bd-4a8e-8a43-b803d03e0bee","name":"","price":9,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"a3381117-ece9-495b-94cb-7a8799b5a66c","name":"Kitkat","description":"","visible":true,"variants":[{"id":"a3381117-ef28-421b-bc23-0ea6d77e3f8d","name":"Branco","price":7,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a3381132-cae8-4732-b0f1-b821db16e4d7","name":"Preto","price":7,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"a3382d55-a1fc-489e-a4af-888971cadf5a","name":"Treno","description":"","visible":true,"variants":[{"id":"a3382d55-a4f7-43fb-b6ee-bd964f281766","name":"Limão","price":7,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a3382d65-be5e-47ae-8eee-b7e3f01db957","name":"Duo","price":7,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a3382d7a-c8a4-4c70-a3b6-5b376e800f06","name":"Maracujá","price":7,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"a3382df6-e5bf-4e3f-b09e-4f05c476bfad","name":"Trident","description":"","visible":true,"variants":[{"id":"a3382df6-e7c8-4143-a833-3102665a9390","name":"Menta","price":3,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a3382e0a-c662-4e45-993c-f1dc650d2ac9","name":"Melancia","price":3,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a3382e28-2432-4e79-8533-747a6a9477d7","name":"Menta verde","price":3,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]},{"id":"a3382e7a-21c7-4f27-8d2e-b33eec0b451a","name":"Halls","description":"","visible":true,"variants":[{"id":"a3382e7a-2396-4c6e-838d-ce04f6ec8f01","name":"Morango","price":3,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true},{"id":"a3382e8e-5028-46c3-9d2c-da2c8196aff1","name":"Extra forte","price":3,"stock":100,"manual_available":true,"availability_status":"AVAILABLE","visible":true}],"modifier_categories":[]}]}];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

let CACHE_CARDAPIO = { expira: 0, dados: null };
let CACHE_TAXA = { expira: 0, valor: null };
let CACHE_SITE_VIVO = { expira: 0, dados: null };
let CACHE_CORRECOES_SYNC = { expira: 0 };
let CACHE_ORDERS_SYNC = { expira: 0 };
const MEMORIA_KV = new Map();

// Fallback para Coca-Cola Zero 2L da lista fixa caso não exista como produto separado no menu
const BEBIDAS_FIXAS = [
  {
    id: "fixa-cocazero-2l-grp",
    nome: "Coca-Cola Zero",
    aliases: ["coca cola zero 2", "coca-cola zero 2", "coca zero 2l", "coca zero 2 litros", "coca cola zero"],
    variantes: [
      { id: "fixa-cocazero-2l", name: "2 litros", price: 18.0, aliases: ["2l", "2lts", "2 litros", "2 litro", "dois litros", "garrafa", "pet"] },
      { id: "fixa-cocazero-lata", name: "Lata 350ml", price: 7.0, aliases: ["lata", "350ml", "350 ml", "latinha"] }
    ]
  }
];

function out(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS
    }
  });
}

function formatarMensagem(texto) {
  return `🟠 *KI DELÍCIA*
━━━━━━━━━━━━━━━━━━
${String(texto || "").trim()}
━━━━━━━━━━━━━━━━━━
🧡 *Sabor que conquista!*`;
}

/* MENSAGEM INICIAL (MANTIDA EXATAMENTE COMO ORIGINAL) */
function saudacaoHora() {
  const hora = Number(
    new Intl.DateTimeFormat("pt-BR", {
      hour: "numeric",
      hour12: false,
      timeZone: "America/Sao_Paulo"
    }).format(new Date())
  );
  if (hora >= 5 && hora < 12) return "Bom dia";
  if (hora >= 12 && hora < 18) return "Boa tarde";
  return "Boa noite";
}

function mensagemInicial() {
  return `${saudacaoHora()}! Seja bem-vindo à *KiDelícia!* 🍕🧡
🛒 Faça seu pedido diretamente pelo nosso site:
🌐 ${SITE_URL}
🤖 Ou deseja continuar nossa conversa pelo atendimento virtual aqui pelo WhatsApp?
É muito bom ter você por aqui!`;
}

/* LISTA FIXA DE BEBIDAS */
function montarListaBebidas() {
  return `🥤 *BEBIDAS*
*Refrigerante 2 litros*👇🏻
Coca-Cola ............R$ 18,00
Coca-Cola Zero ............R$ 18,00
Guaraná antártica...........R$ 16,00
*Refrigerante lata 350ml*
Coca-Cola............R$ 7,00
Coca cola zero......R$ 7,00
*SUCO NATURAL*
SOMENTE DE LARANJA
500ML.....R$10,00
1,5L.......R$30,00
Qual bebida você gostaria de pedir?`;
}

function limpar(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\w\s-]/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function normalizarBusca(s) {
  return limpar(s)
    .replace(/\bpizzas?\s+de\b/g, "pizza")
    .replace(/\bpizzas\b/g, "pizza")
    .replace(/\bpasteis\b/g, "pastel")
    .replace(/\bhamburgueres\b/g, "hamburguer")
    .replace(/\bfristas\b/g, "fritas")
    .replace(/\bchedder\b/g, "cheddar")
    .replace(/\bnatuaral\b/g, "natural")
    .replace(/\bmoster\b/g, "monster")
    .replace(/\bheinek\b/g, "heineken")
    .replace(/\bacrecentar\b/g, "acrescentar")
    .replace(/\b2\s*lts?\b/g, "2 litros")
    .replace(/\b2l\b/g, "2 litros")
    .replace(/\bdois\s+litros\b/g, "2 litros")
    .replace(/\b1[,.]?\s*5\s*lts?\b/g, "1 5 litro")
    .replace(/\b1\s+litro\s+e\s+meio\b/g, "1 5 litro")
    .replace(/\b4\s+queijo\b/g, "4 queijos")
    .replace(/\s+/g, " ")
    .trim();
}

function limparAsteriscos(s) {
  return String(s || "").replace(/\*/g, "").replace(/\s+/g, " ").trim();
}

function dinheiro(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function preco(valor) {
  if (valor === null || valor === undefined || valor === "") return null;
  const n = Number(valor);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function varianteDisponivel(v, produto = null) {
  if (!v || v.visible === false || v.available === false || v.manual_available === false) {
    return false;
  }
  const st = String(v.availability_status || "").toUpperCase();
  if (st === "SOLD_OUT" || st === "UNAVAILABLE") return false;
  if (typeof v.stock === "number" && v.stock <= 0 && produto?.stock_enabled === true) {
    return false;
  }
  return true;
}

function modificadorDisponivel(m) {
  if (!m || m.visible === false || m.available === false || m.manual_available === false) {
    return false;
  }
  const st = String(m.availability_status || "").toUpperCase();
  if (st === "SOLD_OUT" || st === "UNAVAILABLE") return false;
  return true;
}

function localizarKV(env) {
  if (env && env[KV_PREFERIDO]?.get && env[KV_PREFERIDO]?.put) {
    return env[KV_PREFERIDO];
  }
  for (const nome of Object.keys(env || {})) {
    const b = env[nome];
    if (b?.get && b?.put) return b;
  }
  return {
    async get(k) {
      const item = MEMORIA_KV.get(k);
      if (!item) return null;
      if (Date.now() > item.exp) {
        MEMORIA_KV.delete(k);
        return null;
      }
      return item.val;
    },
    async put(k, val, opts) {
      const ttl = Number(opts?.expirationTtl || TEMPO_HISTORICO) * 1000;
      MEMORIA_KV.set(k, { val, exp: Date.now() + ttl });
    }
  };
}

async function lerEstado(kv, chave) {
  try {
    const valor = await kv.get(chave);
    if (!valor) return null;
    return JSON.parse(valor);
  } catch {
    return null;
  }
}

async function salvarEstado(kv, chave, estado) {
  try {
    await kv.put(chave, JSON.stringify(estado), {
      expirationTtl: TEMPO_HISTORICO
    });
  } catch (e) {
    console.error("AVISO SALVAR KV:", String(e?.message || e));
  }
}

async function lerCorpo(request) {
  const texto = await request.text();
  if (!texto) return {};
  try {
    return JSON.parse(texto);
  } catch {
    const params = Object.fromEntries(new URLSearchParams(texto));
    return Object.keys(params).length ? params : { message: texto };
  }
}

function obterMensagem(body) {
  const valores = [
    body.button_reply?.title,
    body.list_reply?.title,
    body.list_reply?.description,
    body.interactive?.button_reply?.title,
    body.interactive?.list_reply?.title,
    body.interactive?.list_reply?.description,
    body.data?.button_reply?.title,
    body.data?.list_reply?.title,
    body.data?.list_reply?.description,
    body.data?.interactive?.button_reply?.title,
    body.data?.interactive?.list_reply?.title,
    body.data?.interactive?.list_reply?.description,
    body.selectedButtonId,
    body.selectedRowId,
    body.buttonText,
    body.buttonTitle,
    body.title,
    body.message,
    body.text,
    body.body,
    body.mensagem,
    body.data?.message,
    body.data?.text,
    body.button_reply?.id,
    body.list_reply?.id,
    body.interactive?.button_reply?.id,
    body.interactive?.list_reply?.id,
    body.data?.button_reply?.id,
    body.data?.list_reply?.id,
    body.data?.interactive?.button_reply?.id,
    body.data?.interactive?.list_reply?.id
  ];
  for (const v of valores) {
    if (typeof v === "string" && v.trim()) return v.trim();
    if (v && typeof v === "object") {
      if (typeof v.text === "string" && v.text.trim()) return v.text.trim();
      if (typeof v.message === "string" && v.message.trim()) return v.message.trim();
      if (typeof v.title === "string" && v.title.trim()) return v.title.trim();
    }
  }
  return "";
}

function extrairIdentificadorConversa(body) {
  const sender = body.sender;
  const valores = [
    typeof sender === "string" ? sender : "",
    sender?.id,
    sender?.jid,
    sender?.chatId,
    sender?.remoteJid,
    body.chatId,
    body.chat_id,
    body.remoteJid,
    body.remote_jid,
    body.from,
    body.contact?.id,
    body.contact?.wa_id,
    body.data?.sender,
    body.data?.chatId,
    body.data?.chat_id,
    body.data?.remoteJid,
    body.data?.from
  ];
  for (const valor of valores) {
    if (typeof valor === "string" && valor.trim()) {
      return valor.trim().replace(/[^\w@.+:-]/g, "_");
    }
    if (typeof valor === "number" && Number.isFinite(valor)) {
      return String(valor);
    }
    if (valor && typeof valor === "object") {
      for (const campo of ["id", "jid", "chatId", "remoteJid", "phone"]) {
        const encontrado = valor[campo];
        if (encontrado !== undefined && encontrado !== null && String(encontrado).trim()) {
          return String(encontrado).trim().replace(/[^\w@.+:-]/g, "_");
        }
      }
    }
  }
  return "sem-identificador";
}

function normalizarTelefoneDigitado(mensagem) {
  let numeros = String(mensagem || "").replace(/\D/g, "");
  if ((numeros.length === 12 || numeros.length === 13) && numeros.startsWith("55")) {
    numeros = numeros.slice(2);
  }
  if (numeros.length < 10 || numeros.length > 11) return "";
  if (numeros.length === 11 && numeros[2] !== "9") return "";
  return numeros;
}

function detectarTipoMidia(body, mensagem = "") {
  let encontrouImagem = false;
  let encontrouAudio = false;
  const chavesImagem = /^(image|imagem|photo|foto|picture|imageMessage|photoMessage)$/i;
  const chavesAudio = /^(audio|áudio|voice|ptt|audioMessage|voiceMessage)$/i;
  function analisar(valor, chave = "", profundidade = 0) {
    if (profundidade > 5 || valor === null || valor === undefined) return;
    if (chavesImagem.test(chave) && valor !== false && valor !== "") encontrouImagem = true;
    if (chavesAudio.test(chave) && valor !== false && valor !== "") encontrouAudio = true;
    if (typeof valor === "string") {
      const v = valor.toLowerCase().trim();
      if (/^image\//.test(v) || /^imagem$|^foto$|^photo$|^image$/.test(v)) encontrouImagem = true;
      if (/^audio\//.test(v) || /^áudio$|^audio$|^voice$|^ptt$/.test(v)) encontrouAudio = true;
      if (/^\[?(imagem|foto|photo|image)( enviada| anexada)?\]?$/i.test(v)) encontrouImagem = true;
      if (/^\[?(audio|áudio|mensagem de voz|voice|ptt)( enviado| recebida)?\]?$/i.test(v)) encontrouAudio = true;
      if (v.includes("image/jpeg") || v.includes("image/png") || v.includes("image/webp")) encontrouImagem = true;
      if (v.includes("audio/ogg") || v.includes("audio/mpeg") || v.includes("audio/mp4") || v.includes("audio/webm")) encontrouAudio = true;
      return;
    }
    if (Array.isArray(valor)) {
      for (const item of valor) analisar(item, chave, profundidade + 1);
      return;
    }
    if (typeof valor === "object") {
      for (const [k, v] of Object.entries(valor)) analisar(v, k, profundidade + 1);
    }
  }
  analisar(body);
  const texto = String(mensagem || "").trim();
  if (/^[📷📸🖼️]+$/.test(texto)) encontrouImagem = true;
  if (/^[🎤🎙️🔊]+$/.test(texto)) encontrouAudio = true;
  if (encontrouAudio) return "audio";
  if (encontrouImagem) return "imagem";
  return null;
}

function respostaImagem() {
  return "Recebemos seu comprovante de pagamento! Obrigado por enviar. Nossa equipe fará a conferência do pagamento. A confirmação será feita após verificarmos o recebimento.";
}

function respostaAudio() {
  return "Não conseguimos ouvir seu áudio no momento. Poderia, por gentileza, digitar sua mensagem? Assim conseguimos ajudar você!";
}

function estaIndoBuscar(mensagem) {
  const t = limpar(mensagem);
  return /estou indo buscar|ja estou indo buscar|to indo buscar|vou buscar agora|estou indo retirar|ja estou indo retirar|to indo retirar|vou retirar agora|estou a caminho.*(buscar|retirar)|ja estou a caminho.*(buscar|retirar)|indo buscar|indo retirar/.test(t);
}

function mencionouRoca(mensagem) {
  const t = limpar(mensagem);
  return /\broca\b|\bna roca\b|\bmoro na roca\b|\blocalidade\b|\bzona rural\b|\bsitio\b|\bfazenda\b|\bchacara\b|\bcorrego\b|\bpovoado\b|\bdistrito\b|\bcomunidade\b|\bassentamento\b|\bzona rural\b|\barea rural\b|\bestrada de terra\b|\bna roca\b|\bpra roca\b|\bda roca\b|\binterior\b|\bpatrimonio\b|\bcabeceira\b|\bsitio do\b|\bfazenda do\b/.test(t);
}

function extrairLocalizacao(body) {
  let encontrada = null;
  function analisar(obj, profundidade = 0) {
    if (!obj || typeof obj !== "object" || profundidade > 7 || encontrada) return;
    if (Array.isArray(obj)) {
      for (const item of obj) analisar(item, profundidade + 1);
      return;
    }
    const lat = obj.latitude ?? obj.lat;
    const lng = obj.longitude ?? obj.lng ?? obj.lon ?? obj.long;
    if (lat !== undefined && lng !== undefined) {
      const latitude = Number(lat);
      const longitude = Number(lng);
      if (Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) {
        encontrada = { latitude, longitude };
        return;
      }
    }
    for (const valor of Object.values(obj)) {
      analisar(valor, profundidade + 1);
      if (encontrada) return;
    }
  }
  analisar(body);
  return encontrada;
}

function subtotalItens(itens) {
  let sub = 0;
  for (const item of itens || []) {
    if (item.precoUnitario !== null) sub += item.precoUnitario * item.quantidade;
  }
  return Math.round(sub * 100) / 100;
}

function totalPedido(estado) {
  const sub = subtotalItens(estado.itens || []);
  if (estado.modoAdicaoSite) {
    const baseSite = Number(estado.pedidoSite?.total || 0);
    return Math.round((baseSite + sub) * 100) / 100;
  }
  const entrega = estado.servico === "DELIVERY" && !estado.taxaPendente
    ? Number(estado.taxaEntrega || 0)
    : 0;
  return Math.round((sub + entrega) * 100) / 100;
}

function extrairValorDinheiro(mensagem) {
  const str = String(mensagem || "");
  const matchValor = str.match(/(?:R\$\s*)?(\d{1,4}(?:[.,]\d{1,2})?)/i);
  const alvo = matchValor ? matchValor[1] : str.replace(/[^\d,.]/g, "");
  if (!alvo) return null;
  let numero;
  if (alvo.includes(",") && alvo.includes(".")) {
    numero = Number(alvo.replace(/\./g, "").replace(",", "."));
  } else if (alvo.includes(",")) {
    numero = Number(alvo.replace(",", "."));
  } else {
    numero = Number(alvo);
  }
  return Number.isFinite(numero) && numero > 0 ? numero : null;
}

/* OLACLICK */
async function ola(method, path, env, body = null, idempotency = null) {
  if (!env.OLA_CLICK_TOKEN) {
    throw new Error("Token da OlaClick não configurado.");
  }
  const headers = {
    "X-API-Key": env.OLA_CLICK_TOKEN,
    "Content-Type": "application/json"
  };
  if (idempotency) headers["Idempotency-Key"] = idempotency;
  const response = await fetch(API + path, {
    method,
    headers,
    ...(body !== null ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(8000)
  });
  const raw = await response.text();
  let data = {};
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = { message: raw };
  }
  if (!response.ok) {
    const detalhe = data.detail || data.message || data.error || data.title || "";
    const codigoErro = data.type || data.code || "";
    const detalheTexto = typeof detalhe === "string" ? detalhe : JSON.stringify(detalhe);
    throw new Error(
      `OlaClick ${method} ${path} HTTP ${response.status}` +
      (codigoErro ? ` [${codigoErro}]` : "") +
      (detalheTexto ? `: ${detalheTexto}` : "")
    );
  }
  return data.data !== undefined ? data.data : data;
}

/* LEITURA AO VIVO DO QUE ESTÁ ATIVADO NO SITE E APLICAÇÃO DE CORREÇÕES DO DONO */
const DIAS_ORDEM_SITE = [
  { key: "monday", label: "Segunda-feira", jsDay: 1 },
  { key: "tuesday", label: "Terça-feira", jsDay: 2 },
  { key: "wednesday", label: "Quarta-feira", jsDay: 3 },
  { key: "thursday", label: "Quinta-feira", jsDay: 4 },
  { key: "friday", label: "Sexta-feira", jsDay: 5 },
  { key: "saturday", label: "Sábado", jsDay: 6 },
  { key: "sunday", label: "Domingo", jsDay: 0 }
];

function decodificarNuxtSite(html) {
  const m = String(html || "").match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
  if (!m) return null;
  const arr = JSON.parse(m[1]);
  function resolve(idx, depth = 0) {
    if (depth > 16) return null;
    if (typeof idx !== "number" || idx < 0 || idx >= arr.length) return idx;
    const val = arr[idx];
    if (val === null || typeof val !== "object") return val;
    if (Array.isArray(val)) {
      if (["ShallowReactive", "Reactive", "ShallowRef", "Ref"].includes(val[0])) {
        return resolve(val[1], depth + 1);
      }
      if (val[0] === "EmptyRef" || val[0] === "EmptyShallowRef") return null;
      return val.map(v => resolve(v, depth + 1));
    }
    const outObj = {};
    for (const [k, v] of Object.entries(val)) outObj[k] = resolve(v, depth + 1);
    return outObj;
  }
  return resolve(0);
}

function formatarHorariosAtivosSite(attentionHours) {
  if (!attentionHours || typeof attentionHours !== "object") {
    return {
      resumo: "Quinta a Sábado: 18:00 às 22:30 | Domingo: 18:30 às 22:00 (Fechado: Segunda, Terça, Quarta)",
      statusAgora: ""
    };
  }
  const abertos = [];
  const fechados = [];
  for (const d of DIAS_ORDEM_SITE) {
    const info = attentionHours[d.key];
    if (info?.is_active && Array.isArray(info.hours) && info.hours.length > 0) {
      abertos.push(`${d.label}: ${info.hours.map(h => `${h.open} às ${h.close}`).join(" e ")}`);
    } else {
      fechados.push(d.label.replace("-feira", ""));
    }
  }
  let statusAgora = "";
  try {
    const agoraSP = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
    const diaHoje = DIAS_ORDEM_SITE.find(d => d.jsDay === agoraSP.getDay());
    const minAgora = agoraSP.getHours() * 60 + agoraSP.getMinutes();
    if (diaHoje) {
      const infoHoje = attentionHours[diaHoje.key];
      if (infoHoje?.is_active && Array.isArray(infoHoje.hours)) {
        statusAgora = "Fechado neste momento";
        for (const h of infoHoje.hours) {
          const [oh, om] = String(h.open || "00:00").split(":").map(Number);
          const [ch, cm] = String(h.close || "00:00").split(":").map(Number);
          if (minAgora >= oh * 60 + om && minAgora <= ch * 60 + cm) {
            statusAgora = `Aberto agora (hoje até ${h.close})`;
            break;
          } else if (minAgora < oh * 60 + om) {
            statusAgora = `Abre hoje às ${h.open}`;
          }
        }
      } else {
        statusAgora = `Fechado hoje (${diaHoje.label})`;
      }
    }
  } catch {}
  return {
    resumo: abertos.join(" | ") + (fechados.length ? ` (Fechado: ${fechados.join(", ")})` : ""),
    statusAgora
  };
}

async function obterDadosAtivosDoSite() {
  if (CACHE_SITE_VIVO.dados && Date.now() < CACHE_SITE_VIVO.expira) {
    return CACHE_SITE_VIVO.dados;
  }
  const padrao = {
    enderecoLoja: "Prç. Manoel Joaquim Teodoro, Imbé de Minas - MG, 35323-000, Brasil",
    horarioResumo: "Quinta a Sábado: 18:00 às 22:30 | Domingo: 18:30 às 22:00 (Fechado: Segunda, Terça, Quarta)",
    statusHorarioAgora: "",
    deliveryAtivo: true,
    taxaEntregaSite: 3.0,
    tempoMedioEntrega: "60 - 120min.",
    pedidoMinimo: null,
    agendamentoAtivo: false,
    retiradaAtiva: true,
    consumoLocalAtivo: true,
    meiosPagamentoAtivos: ["Pix", "Dinheiro", "Cartão"],
    cuponsAtivos: [],
    fidelidadeAtiva: false,
    categoriasVivo: null
  };
  try {
    const r = await fetch(SITE_URL, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; KiDeliciaWorker/1.0)" },
      signal: AbortSignal.timeout(4500)
    });
    if (!r.ok) {
      CACHE_SITE_VIVO = { dados: padrao, expira: Date.now() + 60000 };
      return padrao;
    }
    const html = await r.text();
    const root = decodificarNuxtSite(html);
    if (!root?.pinia) {
      CACHE_SITE_VIVO = { dados: padrao, expira: Date.now() + 60000 };
      return padrao;
    }
    const pinia = root.pinia;
    const comp = pinia.company?.company || {};
    const es = pinia.ecommerceSettings?.ecommerceSettings || {};
    const hInfo = formatarHorariosAtivosSite(
      pinia.attentionHours?.attentionHours || comp.business_hours_settings
    );
    const flatPayments = pinia.paymentMethods?.flatPaymentMethods || [];
    const meios = [];
    for (const pm of flatPayments) {
      if (!pm.delivery && !pm.takeaway && !pm.onsite) continue;
      if (pm.code === "pix" && !meios.includes("Pix")) meios.push("Pix");
      if (pm.code === "cash" && !meios.includes("Dinheiro")) meios.push("Dinheiro");
      if (pm.code === "card" && !meios.includes("Cartão")) meios.push("Cartão");
    }
    const catsRaw = pinia.productsCategories?.originalProductsCategories || [];
    const categoriasVivo = Array.isArray(catsRaw) && catsRaw.length
      ? catsRaw
          .filter(c => c.slug !== "favoritos" && c.visible !== false)
          .map(c => ({
            id: c.id,
            name: c.name,
            visible: c.visible !== false,
            products: (c.products || []).map(pv => ({
              id: pv.id,
              name: pv.name,
              description: pv.description || "",
              visible: pv.visible !== false,
              stock_enabled: Boolean(pv.stock_enabled),
              variants: (pv.product_variants || []).map(vv => ({
                id: vv.id,
                name: vv.name || "",
                price: Number(vv.price ?? 0),
                stock: vv.stock,
                availability_status:
                  (pv.stock_enabled && Number(vv.stock ?? 1) <= 0) || vv.availability_status === "SOLD_OUT"
                    ? "SOLD_OUT"
                    : "AVAILABLE",
                visible: !((pv.stock_enabled && Number(vv.stock ?? 1) <= 0) || vv.availability_status === "SOLD_OUT")
              }))
            }))
          }))
      : null;

    const aoVivo = {
      enderecoLoja: comp.address || padrao.enderecoLoja,
      horarioResumo: hInfo.resumo,
      statusHorarioAgora: hInfo.statusAgora,
      deliveryAtivo: es.delivery?.active !== false,
      taxaEntregaSite:
        typeof es.delivery?.prices?.fixed?.price === "number"
          ? es.delivery.prices.fixed.price
          : padrao.taxaEntregaSite,
      tempoMedioEntrega: es.delivery?.average_time || padrao.tempoMedioEntrega,
      pedidoMinimo:
        typeof es.delivery?.minimum_amount_to_allow === "number"
          ? es.delivery.minimum_amount_to_allow
          : null,
      agendamentoAtivo: Boolean(es.delivery?.scheduled_orders_enabled),
      retiradaAtiva: es.takeaway?.active !== false,
      consumoLocalAtivo: es.onsite?.active !== false,
      meiosPagamentoAtivos: meios.length ? meios : padrao.meiosPagamentoAtivos,
      cuponsAtivos: Array.isArray(pinia.coupons?.coupons)
        ? pinia.coupons.coupons.filter(cp => cp?.code).map(cp => cp.code)
        : [],
      fidelidadeAtiva: Boolean(pinia.loyaltySettings?.loyalty_program?.active),
      categoriasVivo
    };
    CACHE_SITE_VIVO = { dados: aoVivo, expira: Date.now() + 120000 };
    return aoVivo;
  } catch {
    CACHE_SITE_VIVO = { dados: padrao, expira: Date.now() + 60000 };
    return padrao;
  }
}

function aplicarCorrecoesNoProduto(produtoOriginal) {
  if (!CORRECOES_APRENDIDAS.length || !produtoOriginal) return produtoOriginal;
  const prod = JSON.parse(JSON.stringify(produtoOriginal));
  const nomeProdNorm = normalizarBusca(prod.name || "");
  const nomeSemPizza = nomeProdNorm.replace(/^pizza\s+/, "");

  for (const c of CORRECOES_APRENDIDAS) {
    const alvoNorm = normalizarBusca(c.produtoAlvo || "");
    if (!alvoNorm || alvoNorm === "taxa_entrega") continue;
    const alvoSemPizza = alvoNorm.replace(/^pizza\s+/, "");
    const bateu =
      nomeProdNorm === alvoNorm ||
      (alvoSemPizza.length >= 4 && nomeSemPizza === alvoSemPizza) ||
      (alvoNorm.length >= 5 && nomeProdNorm.includes(alvoNorm));
    if (!bateu) continue;

    const textoCorr = normalizarBusca(c.correcaoDono || "");
    const pediuIndisponivel =
      /\b(acabou|esgotou|esgotad[oa]|indisponivel|nao temos mais|nao tem mais|desativad[oa])\b/.test(textoCorr) &&
      (c.novoPreco === null || c.novoPreco === undefined);
    const varAlvo = normalizarBusca(c.varianteAlvo || "");

    if (pediuIndisponivel) {
      if (!varAlvo) prod.visible = false;
      else {
        for (const v of prod.variants || prod.product_variants || []) {
          if (normalizarBusca(v.name || "").includes(varAlvo)) {
            v.visible = false;
            v.availability_status = "SOLD_OUT";
          }
        }
        for (const mc of prod.modifier_categories || []) {
          for (const m of mc.modifiers || []) {
            if (normalizarBusca(m.name || "").includes(varAlvo)) {
              m.visible = false;
              m.availability_status = "SOLD_OUT";
            }
          }
        }
      }
      continue;
    }

    if (typeof c.novoPreco === "number" && Number.isFinite(c.novoPreco) && c.novoPreco >= 0) {
      const vars = prod.variants || prod.product_variants || [];
      const usaCatTamanho = vars.length > 0 && vars.every(v => (preco(v.price) ?? 0) === 0);
      if (usaCatTamanho) {
        const catTam = (prod.modifier_categories || []).find(mc => /tamanho/.test(limpar(mc.name)));
        if (catTam) {
          for (const m of catTam.modifiers || []) {
            const mNorm = normalizarBusca(m.name || "");
            if (!varAlvo || mNorm.includes(varAlvo) || varAlvo.includes(mNorm.split(" ")[0])) {
              m.price = c.novoPreco;
            }
          }
        }
      } else if (vars.length === 1 && !varAlvo) {
        vars[0].price = c.novoPreco;
      } else {
        for (const v of vars) {
          const vNorm = normalizarBusca(v.name || "");
          if (!varAlvo || vNorm.includes(varAlvo) || varAlvo.includes(vNorm.split(" ")[0])) {
            v.price = c.novoPreco;
          }
        }
      }
    }
  }
  return prod;
}

function aplicarCorrecoesNoCardapio(categorias) {
  if (!CORRECOES_APRENDIDAS.length) return categorias;
  return (categorias || []).map(cat => ({
    ...cat,
    products: (cat.products || []).map(p => aplicarCorrecoesNoProduto(p))
  }));
}

async function obterTaxaEntrega(env) {
  const corrTaxa = CORRECOES_APRENDIDAS.find(
    c => c.produtoAlvo === "taxa_entrega" && typeof c.novoPreco === "number" && Number.isFinite(c.novoPreco)
  );
  if (corrTaxa) return corrTaxa.novoPreco;

  if (CACHE_TAXA.valor !== null && Date.now() < CACHE_TAXA.expira) {
    return CACHE_TAXA.valor;
  }
  try {
    const dados = await ola("GET", "/delivery/pricing", env);
    if (dados?.active && String(dados.mode).toUpperCase() === "FIXED") {
      const valor = preco(dados.fixed_price);
      if (valor !== null) {
        CACHE_TAXA = { valor, expira: Date.now() + 90000 };
        return valor;
      }
    }
  } catch (e) {
    console.warn("Fallback taxa do site ao vivo:", String(e?.message || e));
  }
  const siteVivo = await obterDadosAtivosDoSite();
  return siteVivo.taxaEntregaSite ?? 3.0;
}

function buscarProdutoNoCatalogoOficial(id) {
  for (const c of CATALOGO_OFICIAL_KIDELICIA || []) {
    const p = (c.products || []).find(pr => pr.id === id);
    if (p) return p;
  }
  return null;
}

function mesclarComCatalogoOficial(categoriasBrutas) {
  if (!Array.isArray(categoriasBrutas) || !categoriasBrutas.length) {
    return JSON.parse(JSON.stringify(CATALOGO_OFICIAL_KIDELICIA || []));
  }
  return categoriasBrutas.map(cat => ({
    ...cat,
    products: (cat.products || []).map(prod => {
      const oficial = buscarProdutoNoCatalogoOficial(prod.id);
      if (!oficial) return prod;
      return {
        ...oficial,
        ...prod,
        variants: (prod.variants || prod.product_variants || []).length
          ? (prod.variants || prod.product_variants)
          : oficial.variants,
        modifier_categories: Array.isArray(prod.modifier_categories) && prod.modifier_categories.length
          ? prod.modifier_categories
          : oficial.modifier_categories
      };
    })
  }));
}

async function obterCardapio(env) {
  if (CACHE_CARDAPIO.dados && Date.now() < CACHE_CARDAPIO.expira) {
    return aplicarCorrecoesNoCardapio(CACHE_CARDAPIO.dados);
  }
  try {
    const dados = await ola("GET", "/menu", env);
    const listaRaw = Array.isArray(dados)
      ? dados
      : Array.isArray(dados?.categories)
        ? dados.categories
        : null;
    if (listaRaw) {
      const lista = mesclarComCatalogoOficial(JSON.parse(JSON.stringify(listaRaw)));
      const paraEnriquecer = [];
      for (const cat of lista) {
        for (const prod of cat.products || []) {
          if (prod.visible === false) continue;
          const vars = prod.variants || prod.product_variants || [];
          const todosZero = !vars.length || vars.every(v => (preco(v.price) ?? 0) === 0);
          if (todosZero && (!Array.isArray(prod.modifier_categories) || !prod.modifier_categories.length)) {
            paraEnriquecer.push(prod);
          }
        }
      }
      if (paraEnriquecer.length > 0) {
        await Promise.allSettled(
          paraEnriquecer.map(async prod => {
            const det = await ola("GET", `/menu/products/${prod.id}`, env);
            if (det?.modifier_categories) prod.modifier_categories = det.modifier_categories;
            if (det?.variants && !prod.variants) prod.variants = det.variants;
          })
        );
      }
      CACHE_CARDAPIO = { dados: lista, expira: Date.now() + 90000 };
      return aplicarCorrecoesNoCardapio(lista);
    }
  } catch (e) {
    console.warn("Fallback cardápio oficial + site ao vivo:", String(e?.message || e));
  }
  const siteVivo = await obterDadosAtivosDoSite();
  const mesclado = mesclarComCatalogoOficial(siteVivo.categoriasVivo || CATALOGO_OFICIAL_KIDELICIA);
  CACHE_CARDAPIO = { dados: mesclado, expira: Date.now() + 60000 };
  return aplicarCorrecoesNoCardapio(mesclado);
}

/* CATEGORIAS, PRODUTOS E PREÇOS REAIS */
function categoriaOculta(nome) {
  const n = limpar(nome);
  return /^(destaque|destaques|favorito|favoritos)$/.test(n) ||
    /combo|promoc|trufa|bolo|sobremesa|oferta/.test(n) ||
    /pizza 2 sabor|pizza dois sabor|2 sabores|dois sabores/.test(n);
}

function ocultar(nome) {
  const n = limpar(nome);
  return /combo|promoc|trufa|bolo|sobremesa|oferta/.test(n) ||
    /pizza dois sabores|pizza 2 sabores|dois sabores|2 sabores/.test(n);
}

function obterOpcoesPrecoExibicao(produto) {
  const variantesBrutas = produto.variants || produto.product_variants || [];
  const variantesAtivas = variantesBrutas.filter(v => varianteDisponivel(v, produto));

  const temPrecoVariante = variantesAtivas.some(v => (preco(v.price) ?? 0) > 0);
  if (temPrecoVariante) {
    return variantesAtivas.map(v => ({
      nome: limparAsteriscos(v.name || ""),
      preco: preco(v.price)
    }));
  }

  const catTamanho = (produto.modifier_categories || []).find(mc =>
    /escolha o tamanho|tamanho da pizza|\btamanho\b/.test(limpar(mc.name))
  );
  if (catTamanho) {
    const modsTamanho = (catTamanho.modifiers || []).filter(m => modificadorDisponivel(m));
    if (modsTamanho.length) {
      return modsTamanho.map(m => ({
        nome: limparAsteriscos(m.name || ""),
        preco: preco(m.price)
      }));
    }
  }

  if (preco(produto.price) !== null && (preco(produto.price) ?? 0) > 0) {
    return [{ nome: "", preco: preco(produto.price) }];
  }

  return variantesAtivas.map(v => ({
    nome: limparAsteriscos(v.name || ""),
    preco: preco(v.price)
  }));
}

function produtosVisiveis(categorias) {
  const lista = [];
  const idsVistos = new Set();
  for (const categoria of categorias || []) {
    if (categoriaOculta(categoria.name)) continue;
    for (const produto of categoria.products || []) {
      if (produto.visible === false || ocultar(produto.name)) continue;
      if (idsVistos.has(produto.id)) continue;
      idsVistos.add(produto.id);
      const opcoesPreco = obterOpcoesPrecoExibicao(produto);
      if (!opcoesPreco.length) continue;
      lista.push({
        id: produto.id,
        nome: produto.name,
        descricao: String(produto.description || "").replace(/\s+/g, " ").trim(),
        categoria: categoria.name || "",
        opcoesPreco
      });
    }
  }
  return lista;
}

function localizarProdutoPizza2Sabores(categorias) {
  for (const categoria of categorias || []) {
    for (const produto of categoria.products || []) {
      if (produto.visible === false) continue;
      if (/pizza 2 sabores|pizza dois sabores|2 sabores|dois sabores/.test(limpar(produto.name))) {
        return produto;
      }
    }
  }
  return null;
}

function ehPizza(produto) {
  const categoria = limpar(produto.categoria);
  const nome = limpar(produto.nome);
  if (/pastel/.test(nome)) return false;
  return categoria.includes("pizza") || nome.includes("pizza");
}

function ehLanche(produto) {
  const categoria = limpar(produto.categoria);
  const nome = limpar(produto.nome);
  return /lanche|lanches|hamburguer|hamburgueres|burguer|burger|artesanal/.test(categoria) ||
    /\bx-|\bx |burger|burguer|hamburguer/.test(nome);
}

function ehPizzaDoce(produto) {
  const nome = limpar(produto.nome);
  const palavrasDoces = [
    "chocolate", "brigadeiro", "nutella", "morango", "banana",
    "prestigio", "romeu e julieta", "goiabada", "beijinho",
    "doce de leite", "confete", "m&m", "mm", "ovomaltine",
    "kit kat", "oreo", "sensacao", "pacoca", "sonho de valsa",
    "ouro branco", "doce", "mesclado", "ninho"
  ];
  return palavrasDoces.some(p => nome.includes(limpar(p)));
}

function ehPizzaMeiaAMeia(produto) {
  const nome = limpar(produto.nome);
  return /dois sabores|2 sabores|meia a meia|meio a meio/.test(nome);
}

function perguntouMeiaAMeia(mensagem) {
  const t = limpar(mensagem);
  return /meia a meia|meio a meio|dois sabores|2 sabores/.test(t) &&
    !/\bmeia\s+\w+\s+(e\s+|com\s+|\/+\s*)?meia\s+\w+/.test(t);
}

function resumirOpcoesPrecoLinha(opcoes) {
  if (!opcoes?.length) return "";
  if (opcoes.length === 1 && !opcoes[0].nome && opcoes[0].preco !== null) {
    return ` — ${dinheiro(opcoes[0].preco)}`;
  }
  const partes = opcoes.map(o =>
    o.preco !== null
      ? (o.nome ? `${o.nome}: ${dinheiro(o.preco)}` : dinheiro(o.preco))
      : o.nome
  );
  return partes.length ? `\n  ${partes.join(" | ")}` : "";
}

function montarListaPizzas(categorias, doces = false) {
  const produtos = produtosVisiveis(categorias)
    .filter(p => ehPizza(p))
    .filter(p => !ehPizzaMeiaAMeia(p))
    .filter(p => ehPizzaDoce(p) === doces);
  if (!produtos.length) {
    return doces
      ? "No momento, não encontrei pizzas doces cadastradas no cardápio. Quer conhecer nossas pizzas salgadas?"
      : "No momento, não encontrei pizzas salgadas cadastradas no cardápio. Quer conhecer nossas outras opções?";
  }
  const linhas = doces
    ? ["🍫 *NOSSAS PIZZAS DOCES*"]
    : ["🍕 *NOSSAS PIZZAS SALGADAS*"];
  for (const produto of produtos) {
    linhas.push(`• *${produto.nome}*${resumirOpcoesPrecoLinha(produto.opcoesPreco)}`);
  }
  linhas.push("");
  if (doces) {
    linhas.push("Qual pizza doce você gostaria de pedir?");
  } else {
    linhas.push("Deseja ver também as *pizzas doces*?");
  }
  return linhas.join("\n");
}

function montarListaLanches(categorias) {
  const produtos = produtosVisiveis(categorias).filter(p => ehLanche(p));
  if (!produtos.length) {
    return "Não encontrei lanches cadastrados no momento. Quer consultar outra categoria?";
  }
  const porCat = new Map();
  for (const p of produtos) {
    const k = p.categoria || "Lanches";
    if (!porCat.has(k)) porCat.set(k, []);
    porCat.get(k).push(p);
  }
  const linhas = [];
  for (const [catNome, itens] of porCat.entries()) {
    if (linhas.length > 0) linhas.push("");
    linhas.push(`🍔 *${catNome.toUpperCase()}*`);
    for (const prod of itens) {
      linhas.push(`• *${prod.nome}*${resumirOpcoesPrecoLinha(prod.opcoesPreco)}`);
    }
  }
  linhas.push("");
  linhas.push("Qual lanche você gostaria de pedir?");
  return linhas.join("\n");
}

function pediuPizzasDoces(mensagem) {
  const t = limpar(mensagem);
  return /^(pizza(s)? doce(s)?|doce(s)?|ver (as )?pizza(s)? doce(s)?|ver (as )?doce(s)?|quero ver (as )?doce(s)?|mostra (as )?pizza(s)? doce(s)?|quais (sao )?(as )?pizza(s)? doce(s)?)$/.test(t) &&
    !/pizza salgada/.test(t);
}

function pediuPizzas(mensagem) {
  const t = limpar(mensagem);
  if (pediuPizzasDoces(mensagem)) return false;
  if (/calabresa|catupiry|mussarela|mucarela|frango|portuguesa|presunto|bacon|brigadeiro|ninho|mesclado|strogonoff|lombo|queijos|napolitana|cheddar|nutella|banana|ovomaltine/.test(t)) {
    return false;
  }
  return /^(pizza|pizzas|quero pizza|quero pizzas|ver pizza|ver pizzas|mostrar pizza|mostrar pizzas|tem pizza|tem pizzas|quais pizzas|sabores de pizza|sabor de pizza|cardapio de pizza|cardapio de pizzas)$/.test(t) ||
    /^(me mostra|mostra|quero ver|manda|envia) (as )?pizzas?$/.test(t);
}

function pediuLanches(mensagem) {
  const t = limpar(mensagem);
  if (
    /\bx-|\bx |simples|salada|calabresa|bacon|tudo|tonelada|kids|classico|brutos|delicia burguer/.test(t) &&
    !/^(lanche|lanches|hamburguer|hamburgueres|hamburguer tradicional|hamburguer artesanal)$/.test(t)
  ) {
    return false;
  }
  return /^(lanche|lanches|hamburguer|hamburgueres|quero lanche|quero lanches|ver lanche|ver lanches|mostrar lanches|tem lanche|tem lanches|quais lanches|me mostra os lanches|mostra os lanches|cardapio de lanches)$/.test(t) ||
    /^(me mostra|mostra|quero ver|manda|envia) (os )?lanches$/.test(t);
}

function pediuBebidas(mensagem) {
  const t = limpar(mensagem);
  if (/coca|guarana|laranja|h2o|red bull|monster|moster|heinek|coronita|cabare|beats|agua|suco de uva|suco de maracuja|suco de goiaba|suco de pessego|suco 1/.test(t)) {
    return false;
  }
  return /^(bebida|bebidas|refrigerante|refrigerantes|refri|refris|suco|sucos|quero bebida|quero bebidas|ver bebidas|mostrar bebidas|quais bebidas|tem bebidas|cardapio de bebidas)$/.test(t) ||
    /^(me mostra|mostra|manda|envia|quero ver) (as )?(bebidas|bebida|refrigerantes|refrigerante|sucos|suco)$/.test(t);
}

function pediuSaudacao(mensagem) {
  return /^(oi|ola|bom dia|boa tarde|boa noite|oi tudo bem|ola tudo bem|e ai|eai|opa)$/.test(limpar(mensagem));
}

function respostaSim(mensagem) {
  return /^(sim|s|quero|quero sim|pode|pode sim|claro|manda|mostrar|mostra|pode mostrar|quero ver|pode mandar|manda ai|com certeza|sim por favor)$/.test(limpar(mensagem));
}

function respostaNao(mensagem) {
  return /^(nao|n|nao quero|agora nao|depois|nao precisa|deixa|so isso|so isso mesmo|e so|apenas isso|por enquanto nao|nao obrigado|nao obrigada|somente isso|nada mais|pode fechar|finalizar|fechar pedido)$/.test(limpar(mensagem));
}

function montarMenuCategorias(categorias) {
  const nomes = [];
  for (const categoria of categorias || []) {
    if (categoriaOculta(categoria.name)) continue;
    const produtos = (categoria.products || []).filter(p =>
      p.visible !== false && !ocultar(p.name)
    );
    if (produtos.length && categoria.name) {
      nomes.push(`🍽️ *${categoria.name}*`);
    }
  }
  if (!nomes.length) {
    return "Nosso cardápio está sendo atualizado. O que você gostaria de pedir?";
  }
  return `Claro! Estas são as categorias do nosso cardápio:\n\n${nomes.join("\n")}\n\nQual delas você gostaria de conhecer?`;
}

function montarListaCategoria(categorias, nomeCategoria) {
  const procurada = limpar(nomeCategoria).replace(/w$/, "").trim();
  if (!procurada) return null;
  const categoria = (categorias || []).find(c => {
    if (categoriaOculta(c.name)) return false;
    const nome = limpar(c.name).replace(/w$/, "").trim();
    if (!nome) return false;
    return (
      nome === procurada ||
      (procurada === "porcoes" && nome.startsWith("porcoes")) ||
      (procurada === "porcao" && nome.startsWith("porcoes")) ||
      (procurada === "chocolates" && nome.includes("chocolates"))
    );
  });
  if (!categoria) return null;
  const produtos = (categoria.products || []).filter(p =>
    p.visible !== false && !ocultar(p.name)
  );
  if (!produtos.length) {
    return `No momento, não encontrei produtos disponíveis em ${categoria.name}.`;
  }
  const linhas = [`🍽️ *${String(categoria.name).toUpperCase()}*`];
  for (const produto of produtos) {
    const opcoes = obterOpcoesPrecoExibicao(produto);
    if (!opcoes.length) continue;
    linhas.push("");
    linhas.push(`• *${produto.name}*`);
    if (produto.description) {
      linhas.push(`  _${String(produto.description).replace(/\s+/g, " ").trim()}_`);
    }
    for (const op of opcoes) {
      if (op.nome && op.preco !== null) {
        linhas.push(`  - ${op.nome}: ${dinheiro(op.preco)}`);
      } else if (op.preco !== null) {
        linhas.push(`  - ${dinheiro(op.preco)}`);
      } else if (op.nome) {
        linhas.push(`  - ${op.nome}`);
      }
    }
  }
  linhas.push("");
  linhas.push("Qual produto você gostaria de pedir?");
  return linhas.join("\n");
}

function montarCardapioCompleto(categorias) {
  const linhas = ["📋 *CARDÁPIO KI DELÍCIA*"];
  for (const categoria of categorias || []) {
    if (categoriaOculta(categoria.name)) continue;
    const produtos = (categoria.products || []).filter(p =>
      p.visible !== false && !ocultar(p.name)
    );
    if (!produtos.length) continue;
    linhas.push("");
    linhas.push(`🍽️ *${categoria.name}*`);
    for (const produto of produtos) {
      const opcoes = obterOpcoesPrecoExibicao(produto);
      if (!opcoes.length) continue;
      linhas.push(`• *${produto.name}*`);
      for (const op of opcoes) {
        if (op.nome && op.preco !== null) {
          linhas.push(`  - ${op.nome}: ${dinheiro(op.preco)}`);
        } else if (op.preco !== null) {
          linhas.push(`  - ${dinheiro(op.preco)}`);
        } else if (op.nome) {
          linhas.push(`  - ${op.nome}`);
        }
      }
    }
  }
  linhas.push("");
  linhas.push(montarListaBebidas());
  return linhas.join("\n");
}

async function detalhesProduto(id, env) {
  const oficial = buscarProdutoNoCatalogoOficial(id);
  try {
    const det = await ola("GET", `/menu/products/${id}`, env);
    const combinado = oficial
      ? {
          ...oficial,
          ...det,
          variants: (det.variants || det.product_variants || []).length
            ? (det.variants || det.product_variants)
            : oficial.variants,
          modifier_categories: Array.isArray(det.modifier_categories) && det.modifier_categories.length
            ? det.modifier_categories
            : oficial.modifier_categories
        }
      : det;
    return aplicarCorrecoesNoProduto(combinado);
  } catch {
    if (oficial) return aplicarCorrecoesNoProduto(oficial);
    for (const c of CACHE_CARDAPIO.dados || []) {
      const p = (c.products || []).find(pr => pr.id === id);
      if (p) return aplicarCorrecoesNoProduto(p);
    }
    throw new Error("Produto não encontrado.");
  }
}

/* ESTADO DA CONVERSA */
function novoEstado(identificador) {
  return {
    etapa: "conversa",
    identificadorConversa: identificador,
    telefonePedido: "",
    inicioEnviado: false,
    itens: [],
    historicoIA: [],
    servico: null,
    nome: "",
    endereco: "",
    pagamento: "",
    taxaEntrega: null,
    aguardando: null,
    pedidoSite: null,
    modoAdicaoSite: false,
    localizacaoCliente: null,
    atendimentoHumano: false,
    taxaPendente: false,
    distanciaEntregaKm: null,
    precisaTroco: null,
    valorPagoDinheiro: null,
    valorTroco: null,
    observacoes: []
  };
}

function contextoPedido(estado) {
  return {
    etapa: estado.etapa,
    modoAdicaoSite: Boolean(estado.modoAdicaoSite),
    produtosNoCarrinho: (estado.itens || []).map(i => ({
      nome: i.nome,
      variante: i.variant_name,
      quantidade: i.quantidade,
      precoUnitario: i.precoUnitario,
      modificadores: (i.modificadores || []).map(m => m.name),
      observacao: i.observacao || ""
    })),
    subtotalCarrinho: subtotalItens(estado.itens || []),
    cliente: estado.nome || estado.pedidoSite?.nome || "",
    endereco: estado.endereco || estado.pedidoSite?.endereco || "",
    telefone: estado.telefonePedido || estado.pedidoSite?.telefone || "",
    servico: estado.servico || estado.pedidoSite?.servico || "",
    pagamento: estado.pagamento || estado.pedidoSite?.pagamento || "",
    observacoes: estado.observacoes || [],
    aguardando: estado.aguardando?.tipo || null,
    pedidoSiteIdentificado: estado.pedidoSite?.recebido
      ? {
          codigo: estado.pedidoSite.codigo || estado.pedidoSite.dailyNumber || estado.pedidoSite.publicId || "",
          nome: estado.pedidoSite.nome,
          servico: estado.pedidoSite.servico,
          endereco: estado.pedidoSite.endereco,
          pagamento: estado.pedidoSite.pagamento,
          totalAtual: estado.pedidoSite.total,
          itensOriginais: estado.pedidoSite.itensTexto,
          itensJaAdicionadosPeloRobo: estado.pedidoSite.itensAdicionados
        }
      : null
  };
}

/* IDENTIFICAÇÃO COMPLETA DE PEDIDOS RECEBIDOS PELO SITE */
function ehPedidoSite(mensagem) {
  const raw = String(mensagem || "");
  const t = limpar(raw);
  if (t.length < 35) return false;
  const temTotal = /\btotal\b/.test(t) || /r\$\s*\d/.test(raw.toLowerCase());
  if (!temTotal) return false;

  const temAssinaturaOlaClick =
    /ola\.click|olaclick|venho de|ki-delicia/.test(raw.toLowerCase()) ||
    /\bpe-[a-z0-9]{4,}/i.test(raw);

  const marcadores = [
    /tipo de (servico|entrega|pedido)|para (retirar|levar)|entrega em domicilio/,
    /\bsubtotal\b/,
    /total a pagar|valor total/,
    /forma de pagamento|metodo de pagamento|meio de pagamento|pagamento\s*:/,
    /taxa de (entrega|servico)|custo de (entrega|envio)|entrega\s*:/,
    /\bendereco\b|\bdirecao\b|\bentregar em\b/,
    /telefone|celular|whatsapp|contato/,
    /\bnome\b|\bcliente\b/,
    /\bprodutos?\b|\bmeu pedido\b|\bitens\b/,
    /\bpedido\b|\bcodigo\b/,
    /\d+\s*x\s+[a-z]/
  ];
  const contagem = marcadores.filter(r => r.test(t)).length;
  if (temAssinaturaOlaClick && contagem >= 2) return true;
  const temSecaoItens = /\bprodutos?\b|\bmeu pedido\b|\bitens\b/.test(t) || /\d+\s*x\s+[a-z]/.test(t);
  return temSecaoItens && contagem >= 4;
}

function mencionouPedidoFeitoNoSite(mensagem) {
  const t = limpar(mensagem);
  return /(fiz|acabei de fazer|mandei|enviei|realizei|pedi|comprei).{0,25}\b(pedido )?(no|pelo|la no) site\b|\bmeu pedido do site\b|\badicionar.{0,25}pedido do site\b|\bincluir.{0,25}pedido do site\b/.test(t);
}

function limparCampoResumo(valor) {
  return String(valor || "").replace(/^[*_\s:-]+|[*_\s]+$/g, "").trim();
}

function extrairDadosPedidoSite(mensagem) {
  const texto = String(mensagem || "");
  const linhas = texto.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

  let codigo = "";
  const matchPE = texto.match(/\b(PE-[A-Z0-9-]{3,20})\b/i);
  const matchCod =
    texto.match(/(?:c[oó]digo(?: do pedido)?|pedido(?:\s*n[º°o.]?)?)\s*[:#-]?\s*([A-Z0-9-]{1,20})/i) ||
    texto.match(/#(\d{1,8})\b/);
  if (matchPE) codigo = matchPE[1].toUpperCase();
  else if (matchCod && !/^(de|do|da|pelo|feito|confirmado)$/i.test(matchCod[1])) {
    codigo = matchCod[1];
  }

  let nome = "";
  let telefone = "";
  let endereco = "";
  let servico = null;
  let pagamento = "";
  let subtotal = null;
  let taxaEntrega = null;
  let total = null;
  const itensTexto = [];

  for (const linha of linhas) {
    const semEmoji = linha.replace(/^[^\w*#•-]+/, "").trim();
    const lLimpa = limpar(semEmoji);

    if (!nome) {
      const mNome = semEmoji.match(/^\*?(?:nome|cliente|recebedor)\*?\s*:\s*(.+)$/i);
      if (mNome) nome = limparCampoResumo(mNome[1]);
    }
    if (!telefone) {
      const mTel = semEmoji.match(/^\*?(?:telefone|celular|whatsapp|fone|contato)\*?\s*:\s*(.+)$/i);
      if (mTel) {
        telefone = normalizarTelefoneDigitado(mTel[1]) || limparCampoResumo(mTel[1]).replace(/[^\d+]/g, "");
      }
    }
    if (!endereco) {
      const mEnd = semEmoji.match(/^\*?(?:endere[cç]o(?: de entrega)?|dire[cç][aã]o|entregar em|local de entrega)\*?\s*:\s*(.+)$/i);
      if (mEnd) endereco = limparCampoResumo(mEnd[1]);
    }
    if (!servico && /tipo de (servico|pedido|entrega)|modalidade/.test(lLimpa)) {
      if (/retira|balcao|levar|buscar|loja|takeaway/.test(lLimpa)) servico = "TAKEAWAY";
      else if (/delivery|entrega|domicilio|envio/.test(lLimpa)) servico = "DELIVERY";
    }
    if (!pagamento && /(forma de |metodo de |meio de )?pagamento\s*:/.test(lLimpa)) {
      const detectado = detectarPagamento(semEmoji);
      if (detectado) pagamento = detectado;
    }
    if (subtotal === null && /\bsubtotal\b/.test(lLimpa)) {
      subtotal = extrairValorDinheiro(semEmoji);
    }
    if (
      taxaEntrega === null &&
      /\b(taxa de entrega|custo de entrega|custo de envio|frete|entrega)\b/.test(lLimpa) &&
      !/tipo de entrega|endereco de entrega/.test(lLimpa)
    ) {
      const val = extrairValorDinheiro(semEmoji);
      if (val !== null) taxaEntrega = val;
    }
    if (/total a pagar|valor total/.test(lLimpa) || (/^\*?total\b/.test(lLimpa) && !/subtotal/.test(lLimpa))) {
      const val = extrairValorDinheiro(semEmoji);
      if (val !== null) total = val;
    }
    if (
      /^([•*-]\s*)?\d+\s*x\s+.+/i.test(semEmoji) ||
      (/^[•-]\s+.+r\$\s*\d/i.test(semEmoji) && !/subtotal|total|entrega/.test(lLimpa))
    ) {
      itensTexto.push(limparCampoResumo(semEmoji));
    }
  }

  if (total === null) {
    const mTotal =
      texto.match(/total a pagar[^\d\n]{0,20}([\d.]+,\d{2}|\d+(?:\.\d{2})?)/i) ||
      texto.match(/(?<!sub)total[^\d\n]{0,20}([\d.]+,\d{2}|\d+(?:\.\d{2})?)/i);
    if (mTotal) total = extrairValorDinheiro(mTotal[1]);
  }
  if (!pagamento) {
    const mPag = texto.match(/(?:pagamento|pagar com)[^\n:]*:\s*([^\n]+)/i);
    if (mPag) pagamento = detectarPagamento(mPag[1]) || "";
  }
  if (!servico) {
    const tGeral = limpar(texto);
    if (/retirar na loja|retirada no balcao|para levar|vou buscar/.test(tGeral)) servico = "TAKEAWAY";
    else if (endereco || /delivery|custo de entrega|taxa de entrega/.test(tGeral)) servico = "DELIVERY";
  }

  return {
    recebido: true,
    em: new Date().toISOString(),
    resumo: texto.slice(0, 2000),
    codigo,
    olaOrderId: "",
    publicId: matchPE ? matchPE[1].toUpperCase() : "",
    dailyNumber: codigo && /^\d+$/.test(codigo) ? codigo : "",
    nome,
    telefone,
    endereco,
    servico,
    pagamento,
    subtotal,
    taxaEntrega,
    totalOriginal: total,
    total,
    itensTexto,
    itensAdicionados: []
  };
}

async function sincronizarPedidoSiteComOlaClick(pedidoSite, env) {
  if (!env?.OLA_CLICK_TOKEN) return;
  try {
    const lista = await ola("GET", "/orders?sort=-created_at&per_page=25", env);
    const pedidos = Array.isArray(lista) ? lista : (Array.isArray(lista?.data) ? lista.data : []);
    if (!pedidos.length) return;

    const telAlvo = normalizarTelefoneDigitado(pedidoSite.telefone);
    const nomeAlvo = limpar(pedidoSite.nome);
    const codAlvo = limpar(pedidoSite.codigo);

    const encontrado = pedidos.find(p => {
      if (!p) return false;
      const pubId = String(p.public_id || "");
      const daily = String(p.daily_number || "");
      if (pedidoSite.publicId && pubId.toUpperCase() === pedidoSite.publicId.toUpperCase()) return true;
      if (codAlvo && (limpar(pubId) === codAlvo || limpar(daily) === codAlvo)) return true;
      const telPedido = normalizarTelefoneDigitado(p.client?.phone_number || p.phone_number || p.client_phone || "");
      if (telAlvo && telPedido && telAlvo === telPedido) return true;
      const nomePedido = limpar(p.client?.name || p.client_name || p.order_title || "");
      if (nomeAlvo && nomeAlvo.length >= 4 && nomePedido && nomePedido.includes(nomeAlvo)) return true;
      return false;
    });

    if (encontrado) {
      pedidoSite.olaOrderId = String(encontrado.id || pedidoSite.olaOrderId || "");
      pedidoSite.publicId = String(encontrado.public_id || pedidoSite.publicId || "");
      if (encontrado.daily_number !== undefined && encontrado.daily_number !== null) {
        pedidoSite.dailyNumber = String(encontrado.daily_number);
      }
      if (!pedidoSite.codigo) pedidoSite.codigo = pedidoSite.dailyNumber || pedidoSite.publicId;
      if (!pedidoSite.nome && encontrado.client?.name) pedidoSite.nome = String(encontrado.client.name);
      if (!pedidoSite.servico && encontrado.service_type) {
        const st = String(encontrado.service_type).toUpperCase();
        if (st === "DELIVERY" || st === "TAKEAWAY") pedidoSite.servico = st;
      }
    }
  } catch (e) {
    console.warn("AVISO CONSULTA PEDIDO SITE OLACLICK:", String(e?.message || e));
  }
}

function mensagemDadosPix(valorSugerido = null) {
  return `💠 *PAGAMENTO VIA PIX*
Titular: *${PIX_TITULAR}*
Chave Pix (CNPJ):
*${PIX_CHAVE}*${valorSugerido !== null ? `\nValor: *${dinheiro(valorSugerido)}*` : ""}
Após realizar o pagamento, envie o comprovante por aqui.
A confirmação do pedido não depende do envio imediato do comprovante. Nossa equipe fará a conferência do pagamento.`;
}

function respostaRecebimentoSite(pedidoSite) {
  const partes = [
    "Pedido confirmado com sucesso! 🍕🧡",
    "",
    "Identificamos o seu pedido feito pelo site da KiDelícia!"
  ];
  const detalhes = [];
  if (pedidoSite.codigo) detalhes.push(`• *Pedido:* #${pedidoSite.codigo}`);
  if (pedidoSite.nome) detalhes.push(`• *Cliente:* ${pedidoSite.nome}`);
  if (pedidoSite.itensTexto?.length) detalhes.push(`• *Itens identificados:* ${pedidoSite.itensTexto.length}`);
  if (pedidoSite.total !== null) detalhes.push(`• *Total:* ${dinheiro(pedidoSite.total)}`);
  if (pedidoSite.pagamento) detalhes.push(`• *Pagamento:* ${pedidoSite.pagamento}`);
  if (detalhes.length) {
    partes.push("");
    partes.push(detalhes.join("\n"));
  }
  if (pedidoSite.pagamento === "Pix") {
    pedidoSite.pixEnviado = true;
    partes.push("");
    partes.push(mensagemDadosPix(pedidoSite.total));
  }
  partes.push("");
  partes.push("Se tiver qualquer dúvida ou quiser *adicionar mais algum produto* ao seu pedido do site, é só me falar por aqui!");
  return partes.join("\n");
}

/* CONFIGURAÇÃO BLINDADA DOS PRODUTOS:
 * - REMOVE 100% OS ADICIONAIS ("ACRECENTAR NA PIZZA", "ACRECENTAR NO LANCHE")
 * - RESOLVE AUTOMATICAMENTE BORDAS/MOLHOS/ADICIONAL GRÁTIS SEM TRAVAR O CLIENTE EM SUB-ETAPAS
 * - PERGUNTA APENAS TAMANHO OU SABORES QUANDO ESTRITAMENTE NECESSÁRIO */
function ehCategoriaAdicionalPizzaLanche(nomeCat, required) {
  const nome = normalizarBusca(nomeCat);
  if (/acrescentar na pizza|acrescentar no lanche|adicionar na pizza|adicionar no lanche|adicionais da pizza|adicionais do lanche|adicionais de lanche|ingredientes extras|turbinar/.test(nome)) {
    return true;
  }
  if (!required && /\b(acrescentar|adicional|adicionais|acrescimo|extra)\b/.test(nome)) {
    return true;
  }
  return false;
}

function ehCategoriaResolucaoAutomatica(nomeCat) {
  const nome = normalizarBusca(nomeCat);
  return /\b(borda|molhos?|adicional gratis)\b/.test(nome);
}

function resolverModificadorAutomaticoDaCategoria(categoria, textoHint = "") {
  const mods = (categoria.modifiers || [])
    .filter(m => modificadorDisponivel(m))
    .map(m => ({
      id: m.id,
      name: limparAsteriscos(m.name),
      price: preco(m.price) ?? 0
    }));
  if (!mods.length) return null;

  const t = normalizarBusca(textoHint);
  const nomeCat = normalizarBusca(categoria.name);

  if (t) {
    if (/\bborda\b/.test(nomeCat) && /\bborda\b/.test(t) && !/\bsem borda\b/.test(t)) {
      const pedida = mods.find(m => {
        const mn = normalizarBusca(m.name).replace(/^borda de /, "").trim();
        return mn && mn !== "sem borda" && t.includes(mn);
      });
      if (pedida) {
        return { modifier_id: pedida.id, name: pedida.name, preco: pedida.price, quantity: 1 };
      }
    }
    if (/\bmolhos?\b/.test(nomeCat)) {
      if (/\b(sem molho|nao gosto de molho)\b/.test(t)) {
        const semMolho = mods.find(m => /nao gosto|sem molho/.test(normalizarBusca(m.name)));
        if (semMolho) return { modifier_id: semMolho.id, name: semMolho.name, preco: semMolho.price, quantity: 1 };
      }
      for (const m of mods) {
        const mn = normalizarBusca(m.name);
        if (mn && !/nao gosto/.test(mn) && t.includes(mn)) {
          return { modifier_id: m.id, name: m.name, preco: m.price, quantity: 1 };
        }
      }
    }
    if (/\badicional gratis\b/.test(nomeCat)) {
      for (const m of mods) {
        const mn = normalizarBusca(m.name);
        if (mn && t.includes(mn)) {
          return { modifier_id: m.id, name: m.name, preco: m.price, quantity: 1 };
        }
      }
    }
  }

  const neutroZero =
    mods.find(m => /^sem borda$/.test(normalizarBusca(m.name))) ||
    mods.find(m => /^nao gosto de molho$/.test(normalizarBusca(m.name))) ||
    mods.find(m => (m.price ?? 0) === 0) ||
    mods[0];

  return neutroZero
    ? { modifier_id: neutroZero.id, name: neutroZero.name, preco: neutroZero.price, quantity: 1 }
    : null;
}

function categoriasDeModificadores(produto) {
  return (produto.modifier_categories || [])
    .filter(c => {
      if (c.visible === false || c.is_active === false) return false;
      if (ehCategoriaAdicionalPizzaLanche(c.name, Boolean(c.required))) return false;
      if (ehCategoriaResolucaoAutomatica(c.name)) return false;
      return (c.modifiers || []).some(m => modificadorDisponivel(m));
    })
    .map(c => ({
      id: c.id,
      name: limparAsteriscos(c.name),
      required: Boolean(c.required),
      min_modifiers: Math.max(0, Number(c.min_modifiers) || 0),
      max_modifiers: Math.max(1, Number(c.max_modifiers) || 1),
      modifiers: (c.modifiers || [])
        .filter(m => modificadorDisponivel(m))
        .map(m => ({
          id: m.id,
          name: limparAsteriscos(m.name),
          price: preco(m.price)
        }))
    }));
}

function coletarModificadoresAutomaticosDoProduto(produto, textoHint = "") {
  const autoMods = [];
  for (const c of produto.modifier_categories || []) {
    if (c.visible === false || c.is_active === false) continue;
    if (ehCategoriaAdicionalPizzaLanche(c.name, Boolean(c.required))) continue;
    if (!ehCategoriaResolucaoAutomatica(c.name)) continue;
    if (!c.required && !textoHint) continue;
    const escolhido = resolverModificadorAutomaticoDaCategoria(c, textoHint);
    if (escolhido) autoMods.push(escolhido);
  }
  return autoMods;
}

function localizarProduto(nome, produtos) {
  const procurado = normalizarBusca(nome);
  if (!procurado) return null;
  const semPrefixo = procurado
    .replace(/^(pizza doce de |pizza doce |pizza de |pizza |hamburguer |lanche |porcao de |porcao |refrigerante |cerveja )/, "")
    .trim();

  const exato =
    produtos.find(p => normalizarBusca(p.nome) === procurado) ||
    (semPrefixo ? produtos.find(p => normalizarBusca(p.nome) === semPrefixo) : null) ||
    (semPrefixo ? produtos.find(p => normalizarBusca(p.nome).replace(/^pizza /, "") === semPrefixo) : null);
  if (exato) return exato;

  const ordenados = [...produtos].sort((a, b) => b.nome.length - a.nome.length);
  return (
    ordenados.find(p => {
      const n = normalizarBusca(p.nome);
      return procurado.includes(n) || n.includes(procurado);
    }) ||
    (semPrefixo && semPrefixo.length >= 4
      ? ordenados.find(p => {
          const n = normalizarBusca(p.nome).replace(/^pizza /, "");
          return n.includes(semPrefixo) || semPrefixo.includes(n);
        })
      : null) ||
    null
  );
}

function localizarBebidaFixa(textoBusca, varianteHint = "") {
  const combinado = normalizarBusca(`${textoBusca} ${varianteHint}`);
  if (!combinado) return null;
  for (const grupo of BEBIDAS_FIXAS) {
    const bateu = grupo.aliases.some(al => combinado.includes(normalizarBusca(al)));
    if (!bateu) continue;
    let varianteEncontrada = null;
    for (const v of grupo.variantes) {
      if (
        normalizarBusca(v.name) === normalizarBusca(varianteHint) ||
        v.aliases.some(al => combinado.includes(normalizarBusca(al)))
      ) {
        varianteEncontrada = v;
        break;
      }
    }
    return { grupo, variante: varianteEncontrada };
  }
  return null;
}

function recalcularTrocoSeNecessario(estado) {
  if (
    estado.pagamento === "Dinheiro" &&
    estado.precisaTroco === true &&
    estado.valorPagoDinheiro !== null
  ) {
    const tot = totalPedido(estado);
    if (estado.valorPagoDinheiro >= tot) {
      estado.valorTroco = Math.round((estado.valorPagoDinheiro - tot) * 100) / 100;
    } else {
      estado.precisaTroco = null;
      estado.valorPagoDinheiro = null;
      estado.valorTroco = null;
    }
  }
}

function montarBlocoCarrinhoAtual(estado) {
  if (!estado.itens?.length) return "";
  const linhas = estado.itens.map(it => {
    const dets = [
      it.variant_name,
      ...(it.modificadores || [])
        .map(m => limparAsteriscos(m.name))
        .filter(n => !/^(sem borda|nao gosto de molho|maionese comum|m&m)$/i.test(n.trim()))
    ].filter(Boolean).join(", ");
    const val = it.precoUnitario !== null ? ` — ${dinheiro(it.precoUnitario * it.quantidade)}` : "";
    return `• ${it.quantidade}x ${it.nome}${dets ? ` (${dets})` : ""}${val}`;
  });
  return `🛒 *Itens anotados no seu pedido:*\n${linhas.join("\n")}\nSubtotal dos produtos: *${dinheiro(subtotalItens(estado.itens))}*`;
}

function textoAposAdicionarItem(quantidade, nome, detalheVarianteMods, precoUnit, estado) {
  const desc = `${quantidade}x ${nome}${detalheVarianteMods ? ` (${detalheVarianteMods})` : ""}${precoUnit !== null ? ` — ${dinheiro(precoUnit * quantidade)}` : ""}`;
  const blocoCarrinho = `\n\n${montarBlocoCarrinhoAtual(estado)}`;
  if (estado.modoAdicaoSite && estado.pedidoSite?.recebido) {
    return `✅ Adicionei *${desc}* para incluir junto ao seu pedido do site!${blocoCarrinho}\n\nDeseja adicionar mais algum item ou já posso confirmar essa inclusão no seu pedido?`;
  }
  return `✅ Adicionei *${desc}* ao seu pedido!${blocoCarrinho}\n\nDeseja acrescentar mais alguma coisa ou já podemos fechar?`;
}

function adicionarItemConfigurado(pendente, estado) {
  const variante = pendente.varianteEscolhida;
  const modificadoresManuais = pendente.modificadoresEscolhidos || [];
  const modificadoresAuto = pendente.modificadoresAutomaticos || [];
  const modificadores = [
    ...modificadoresManuais,
    ...modificadoresAuto.filter(am => !modificadoresManuais.some(mm => mm.modifier_id === am.modifier_id))
  ];
  const quantidade = Math.max(1, Math.min(30, Number(pendente.quantidade) || 1));
  const precoBase = preco(variante.price);
  let totalMods = 0;
  for (const m of modificadores) {
    if (m.preco !== null) totalMods += m.preco * (m.quantity || 1);
  }
  let precoUnitario = precoBase === null ? null : precoBase + totalMods;

  if (!precoUnitario || precoUnitario <= 0) {
    const prodOficial = buscarProdutoNoCatalogoOficial(pendente.produto_id);
    if (prodOficial) {
      const opcoes = obterOpcoesPrecoExibicao(prodOficial);
      const opComp =
        opcoes.find(o => o.nome && modificadores.some(m => normalizarBusca(m.name).includes(normalizarBusca(o.nome)))) ||
        opcoes[0];
      if (opComp?.preco && opComp.preco > 0) {
        precoUnitario = opComp.preco + totalMods;
      }
    }
  }

  const ehBebidaFixa = Boolean(pendente.bebidaFixa);
  const mapaComboMods = new Map();
  for (const m of modificadores) {
    if (!m.modifier_id) continue;
    mapaComboMods.set(m.modifier_id, (mapaComboMods.get(m.modifier_id) || 0) + (m.quantity || 1));
  }

  const rotulosRelevantes = [
    variante.name ? limparAsteriscos(variante.name) : "",
    ...modificadores
      .map(m => limparAsteriscos(m.name))
      .filter(n => !/^(sem borda|nao gosto de molho|maionese comum|m m)$/i.test(limpar(n)))
  ].filter(Boolean);

  const assinaturaMods = rotulosRelevantes.join("|");
  const itemExistente = estado.itens.find(it => {
    const assIt = [
      it.variant_name,
      ...(it.modificadores || [])
        .map(m => limparAsteriscos(m.name))
        .filter(n => !/^(sem borda|nao gosto de molho|maionese comum|m m)$/i.test(limpar(n)))
    ].filter(Boolean).join("|");
    return (
      it.nome === pendente.produto_nome &&
      assIt === assinaturaMods &&
      (it.observacao || "") === (pendente.observacao || "")
    );
  });

  if (itemExistente) {
    itemExistente.quantidade += quantidade;
    if (itemExistente.combo) itemExistente.combo.quantity = itemExistente.quantidade;
  } else {
    estado.itens.push({
      nome: pendente.produto_nome,
      quantidade,
      variant_name: variante.name ? limparAsteriscos(variante.name) : "",
      variant_id: ehBebidaFixa ? null : variante.id,
      precoBase,
      precoUnitario,
      modificadores,
      observacao: pendente.observacao || "",
      bebidaFixa: ehBebidaFixa,
      combo: ehBebidaFixa
        ? null
        : {
            variant_id: variante.id,
            quantity: quantidade,
            modifiers: Array.from(mapaComboMods.entries()).map(([modifier_id, quantity]) => ({
              modifier_id,
              quantity
            }))
          }
    });
  }

  recalcularTrocoSeNecessario(estado);
  estado.aguardando = { tipo: "mais_produtos" };
  return textoAposAdicionarItem(quantidade, pendente.produto_nome, rotulosRelevantes.join(", "), precoUnitario, estado);
}

function encontrarOpcaoNegativaCategoria(categoria) {
  return (categoria.modifiers || []).find(m =>
    /^(sem borda|nao gosto de molho|sem molho|nenhum|nenhuma|nao quero)$/.test(limpar(m.name))
  ) || null;
}

function perguntarCategoriaModificador(pendente) {
  const categorias = pendente.categorias || [];
  while (pendente.indiceCategoria < categorias.length) {
    const categoria = categorias[pendente.indiceCategoria];
    if (!categoria.modifiers?.length) {
      pendente.indiceCategoria++;
      continue;
    }
    const jaEscolhidosNaCat = Number(pendente.qtdEscolhidaCategoriaAtual || 0);
    const minReq = categoria.required ? Math.max(1, categoria.min_modifiers || 1) : 0;

    if (minReq === 2 && jaEscolhidosNaCat === 1) {
      const opcoes = categoria.modifiers
        .map(m => `• ${m.name}${m.price !== null && m.price > 0 ? ` (+${dinheiro(m.price)})` : ""}`)
        .join("\n");
      return `Ótimo! E qual será o *segundo sabor* da sua pizza?\n\n${opcoes}`;
    }

    const ehTamanho = /tamanho/.test(limpar(categoria.name));
    const ehDoisSabores = minReq === 2 && categoria.max_modifiers === 2;
    const opcoes = categoria.modifiers
      .map(m => {
        if (ehTamanho) {
          return `• ${m.name}${m.price !== null ? ` (${dinheiro(m.price)})` : ""}`;
        }
        if (ehDoisSabores) {
          return `• ${m.name}${m.price !== null && m.price > 0 ? ` (+${dinheiro(m.price)})` : " (sem acréscimo)"}`;
        }
        return `• ${m.name}${m.price !== null ? ` (${dinheiro(m.price)})` : ""}`;
      })
      .join("\n");

    const temOpcaoNegativa = Boolean(encontrarOpcaoNegativaCategoria(categoria));
    if (ehDoisSabores) {
      return `Escolha os *2 sabores* para sua *${pendente.produto_nome}*:\n\n${opcoes}`;
    }
    if (categoria.required && !temOpcaoNegativa) {
      return `Qual opção deseja para *${categoria.name}*?\n\n${opcoes}`;
    }
    return `Qual opção deseja para *${categoria.name}*?\n\n${opcoes}\n\nSe não quiser, pode responder "sem" ou "não".`;
  }
  return null;
}

function encontrarVariante(mensagem, variantes) {
  const t = normalizarBusca(mensagem);
  if (!t) return null;

  const exata = variantes.find(v => normalizarBusca(v.name) === t);
  if (exata) return exata;

  const mapaTamanhos = [
    [/\b(pequena|broto|brotinho|4 fatias|\bp\b)\b/, /pequena|broto|brotinho|4 fatias/],
    [/\b(media|medio|6 fatias|\bm\b)\b/, /media|medio|6 fatias/],
    [/\b(grande|8 fatias|\bg\b)\b/, /grande|8 fatias/],
    [/\b(meia 250|250g|meia porcao)\b/, /meia|250/],
    [/\b(completa|inteira|500g)\b/, /completa|500/],
    [/\b(copo|500\s*ml)\b/, /copo|500/],
    [/\b(jarra|1 5 litro)\b/, /jarra|1[,.]?5/]
  ];

  for (const [gatilho, alvo] of mapaTamanhos) {
    if (gatilho.test(t)) {
      const achou = variantes.find(v => alvo.test(normalizarBusca(v.name)));
      if (achou) return achou;
    }
  }

  return variantes.find(v => {
    const nome = normalizarBusca(v.name);
    if (!nome) return false;
    return t.includes(nome) || (t.length >= 4 && nome.includes(t));
  }) || null;
}

function encontrarModificadores(mensagem, categoria) {
  const t = normalizarBusca(mensagem);
  const neg = encontrarOpcaoNegativaCategoria(categoria);

  if (respostaNao(mensagem) || /^(sem|sem borda|sem molho|nao gosto de molho|nenhum|nenhuma|nada)$/.test(t)) {
    return neg ? [neg] : [];
  }

  const ehCatTamanho = /tamanho/.test(limpar(categoria.name));
  if (ehCatTamanho) {
    const v = encontrarVariante(mensagem, categoria.modifiers || []);
    return v ? [v] : [];
  }

  const candidatos = (categoria.modifiers || []).filter(m => {
    const nome = normalizarBusca(m.name);
    const nomeSemPrefixo = nome.replace(/^(borda de |meia |molho |maionese de )/, "").trim();
    if (!nome) return false;
    if (t === nome || (nomeSemPrefixo.length >= 4 && t === nomeSemPrefixo)) return true;
    if (t.includes(nome)) return true;
    if (nomeSemPrefixo.length >= 4 && t.includes(nomeSemPrefixo)) return true;
    if (t.length >= 4 && nome.includes(t)) return true;
    return false;
  });

  if (categoria.max_modifiers === 1 && candidatos.length > 1) {
    candidatos.sort((a, b) => b.name.length - a.name.length);
    return [candidatos[0]];
  }

  return candidatos;
}

async function continuarConfiguracao(mensagem, estado) {
  const pendente = estado.aguardando;
  if (!pendente || pendente.tipo !== "configurar_produto") return null;

  if (pendente.etapa === "variante") {
    const variante = encontrarVariante(mensagem, pendente.variantes || []);
    if (!variante) {
      return `Não consegui identificar a opção escolhida para *${pendente.produto_nome}*. Qual você prefere?\n\n${(pendente.variantes || [])
        .map(v => `• ${v.name}${v.price !== null ? ` (${dinheiro(v.price)})` : ""}`)
        .join("\n")}`;
    }
    pendente.varianteEscolhida = variante;
    pendente.etapa = "modificadores";
    pendente.indiceCategoria = 0;
    pendente.qtdEscolhidaCategoriaAtual = 0;
    const pergunta = perguntarCategoriaModificador(pendente);
    if (pergunta) return pergunta;
    return adicionarItemConfigurado(pendente, estado);
  }

  if (pendente.etapa === "modificadores") {
    const categoria = (pendente.categorias || [])[pendente.indiceCategoria];
    if (!categoria) return adicionarItemConfigurado(pendente, estado);

    const selecionados = encontrarModificadores(mensagem, categoria);
    const minReq = categoria.required ? Math.max(1, categoria.min_modifiers || 1) : 0;
    const maxPermitido = Math.max(minReq || 1, categoria.max_modifiers || 1);

    if (!selecionados.length) {
      if (!categoria.required && (respostaNao(mensagem) || /^(sem|nenhum|nenhuma|nada)$/.test(limpar(mensagem)))) {
        pendente.indiceCategoria++;
        pendente.qtdEscolhidaCategoriaAtual = 0;
        const pergunta = perguntarCategoriaModificador(pendente);
        if (pergunta) return pergunta;
        return adicionarItemConfigurado(pendente, estado);
      }
      return `Por favor, escolha uma das opções disponíveis para *${categoria.name}*:\n\n${categoria.modifiers
        .map(m => `• ${m.name}${m.price !== null ? ` (${dinheiro(m.price)})` : ""}`)
        .join("\n")}`;
    }

    let adicionadosAgora = 0;
    const jaNaCat = Number(pendente.qtdEscolhidaCategoriaAtual || 0);
    for (const mod of selecionados) {
      if (jaNaCat + adicionadosAgora >= maxPermitido) break;
      pendente.modificadoresEscolhidos.push({
        modifier_id: mod.id,
        name: mod.name,
        preco: mod.price,
        quantity: 1
      });
      adicionadosAgora++;
    }

    pendente.qtdEscolhidaCategoriaAtual = jaNaCat + adicionadosAgora;
    if (pendente.qtdEscolhidaCategoriaAtual < minReq) {
      const pergunta = perguntarCategoriaModificador(pendente);
      if (pergunta) return pergunta;
    }

    pendente.indiceCategoria++;
    pendente.qtdEscolhidaCategoriaAtual = 0;
    const pergunta = perguntarCategoriaModificador(pendente);
    if (pergunta) return pergunta;
    return adicionarItemConfigurado(pendente, estado);
  }

  return null;
}

/* PIZZA 2 SABORES USANDO O PRODUTO OFICIAL DO CARDÁPIO DA OLACLICK */
async function iniciarPizzaDoisSabores(textoHint, quantidade, estado, env, cardapio) {
  if (estado.pedidoSite?.recebido) estado.modoAdicaoSite = true;

  const prodBase = localizarProdutoPizza2Sabores(cardapio);
  if (!prodBase) {
    return "No momento não encontrei a opção Pizza 2 Sabores ativa no cardápio.";
  }

  const det = await detalhesProduto(prodBase.id, env);
  const variantesBrutas = det.variants || det.product_variants || [];
  const variantes = variantesBrutas.filter(v => varianteDisponivel(v, det));
  const varianteBase = variantes[0] || { id: det.id, name: "", price: 0 };
  const categorias = categoriasDeModificadores(det);

  const pendente = {
    tipo: "configurar_produto",
    produto_id: det.id,
    produto_nome: det.name || "Pizza 2 Sabores",
    quantidade: Math.max(1, Math.min(30, Number(quantidade) || 1)),
    variantes: [{ id: varianteBase.id, name: varianteBase.name || "", price: preco(varianteBase.price) ?? 0 }],
    varianteEscolhida: { id: varianteBase.id, name: varianteBase.name || "", price: preco(varianteBase.price) ?? 0 },
    categorias,
    indiceCategoria: 0,
    qtdEscolhidaCategoriaAtual: 0,
    modificadoresEscolhidos: [],
    modificadoresAutomaticos: coletarModificadoresAutomaticosDoProduto(det, textoHint),
    observacao: "",
    etapa: "modificadores"
  };

  if (textoHint) {
    while (pendente.indiceCategoria < categorias.length) {
      const cat = categorias[pendente.indiceCategoria];
      const ehTamanho = /tamanho/.test(limpar(cat.name));
      const ehSabores = cat.min_modifiers === 2 && cat.max_modifiers === 2;
      if (ehTamanho) {
        const tam = encontrarVariante(textoHint, cat.modifiers || []);
        if (tam) {
          pendente.modificadoresEscolhidos.push({
            modifier_id: tam.id,
            name: tam.name,
            preco: tam.price,
            quantity: 1
          });
          pendente.indiceCategoria++;
          continue;
        }
        break;
      }
      if (ehSabores) {
        const sabs = encontrarModificadores(textoHint, cat);
        if (sabs.length >= 2) {
          pendente.modificadoresEscolhidos.push(
            { modifier_id: sabs[0].id, name: sabs[0].name, preco: sabs[0].price, quantity: 1 },
            { modifier_id: sabs[1].id, name: sabs[1].name, preco: sabs[1].price, quantity: 1 }
          );
          pendente.indiceCategoria++;
          continue;
        }
        if (sabs.length === 1) {
          pendente.modificadoresEscolhidos.push({
            modifier_id: sabs[0].id,
            name: sabs[0].name,
            preco: sabs[0].price,
            quantity: 1
          });
          pendente.qtdEscolhidaCategoriaAtual = 1;
        }
        break;
      }
      break;
    }
  }

  estado.aguardando = pendente;
  const pergunta = perguntarCategoriaModificador(pendente);
  if (pergunta) return pergunta;
  return adicionarItemConfigurado(pendente, estado);
}

async function adicionarProduto(resultado, estado, env, cardapio) {
  if (estado.pedidoSite?.recebido) {
    estado.modoAdicaoSite = true;
  }
  const nomeBusca = String(resultado.produto || "").trim();
  const varianteBusca = String(resultado.variante || "").trim();
  const qtd = Math.max(1, Math.min(30, Number(resultado.quantidade) || 1));

  if (
    resultado.sabor2 ||
    /pizza 2 sabores|pizza dois sabores|\bmeia\s+.+\bmeia\b/.test(limpar(`${nomeBusca} ${varianteBusca}`))
  ) {
    const combinadoHint = `${nomeBusca} ${resultado.sabor2 || ""} ${varianteBusca}`.trim();
    return await iniciarPizzaDoisSabores(combinadoHint, qtd, estado, env, cardapio);
  }

  const produtos = produtosVisiveis(cardapio);
  const encontrado =
    localizarProduto(`${nomeBusca} ${varianteBusca}`.trim(), produtos) ||
    localizarProduto(nomeBusca, produtos);

  if (!encontrado) {
    const bebida = localizarBebidaFixa(nomeBusca, varianteBusca);
    if (bebida) {
      const pendenteBebida = {
        tipo: "configurar_produto",
        produto_id: bebida.grupo.id,
        produto_nome: bebida.grupo.nome,
        quantidade: qtd,
        bebidaFixa: true,
        variantes: bebida.grupo.variantes.map(v => ({ id: v.id, name: v.name, price: v.price })),
        varianteEscolhida: bebida.variante ? { id: bebida.variante.id, name: bebida.variante.name, price: bebida.variante.price } : null,
        categorias: [],
        indiceCategoria: 0,
        qtdEscolhidaCategoriaAtual: 0,
        modificadoresEscolhidos: [],
        observacao: resultado.observacao || "",
        etapa: bebida.variante ? "modificadores" : "variante"
      };
      estado.aguardando = pendenteBebida;
      if (!bebida.variante) {
        return `Qual tamanho você prefere para *${bebida.grupo.nome}*?\n\n${bebida.grupo.variantes
          .map(v => `• ${v.name} (${dinheiro(v.price)})`)
          .join("\n")}`;
      }
      return adicionarItemConfigurado(pendenteBebida, estado);
    }
    return "Não encontrei esse produto no nosso cardápio. Pode me dizer qual produto ou bebida você deseja?";
  }

  const produto = await detalhesProduto(encontrado.id, env);
  const variantesBrutas = produto.variants || produto.product_variants || [];
  let variantes = variantesBrutas
    .filter(v => varianteDisponivel(v, produto))
    .map(v => ({
      id: v.id,
      name: limparAsteriscos(v.name || ""),
      price: preco(v.price)
    }));

  if (!variantes.length && preco(produto.price) !== null) {
    variantes = [{ id: produto.id, name: "", price: preco(produto.price) }];
  }
  if (!variantes.length) {
    return "Esse produto está indisponível no momento. Gostaria de escolher outra opção?";
  }

  let variante = varianteBusca ? encontrarVariante(varianteBusca, variantes) : null;
  if (!variante && !varianteBusca) {
    variante = encontrarVariante(nomeBusca, variantes);
  }
  if (!variante && variantes.length === 1) {
    variante = variantes[0];
  }

  const textoCompletoHint = `${nomeBusca} ${varianteBusca}`.trim();
  const categorias = categoriasDeModificadores(produto);
  const pendente = {
    tipo: "configurar_produto",
    produto_id: produto.id,
    produto_nome: produto.name || encontrado.nome,
    quantidade: qtd,
    variantes,
    varianteEscolhida: variante || null,
    categorias,
    indiceCategoria: 0,
    qtdEscolhidaCategoriaAtual: 0,
    modificadoresEscolhidos: [],
    modificadoresAutomaticos: coletarModificadoresAutomaticosDoProduto(produto, textoCompletoHint),
    observacao: resultado.observacao || "",
    etapa: variante ? "modificadores" : "variante"
  };

  if (pendente.varianteEscolhida && textoCompletoHint && categorias.length > 0) {
    while (pendente.indiceCategoria < categorias.length) {
      const cat = categorias[pendente.indiceCategoria];
      if (/tamanho/.test(limpar(cat.name))) {
        const tamPre = encontrarVariante(textoCompletoHint, cat.modifiers || []);
        if (tamPre) {
          pendente.modificadoresEscolhidos.push({
            modifier_id: tamPre.id,
            name: tamPre.name,
            preco: tamPre.price,
            quantity: 1
          });
          pendente.indiceCategoria++;
          continue;
        }
        break;
      }
      const modsPre = encontrarModificadores(textoCompletoHint, cat);
      const minReq = cat.required ? Math.max(1, cat.min_modifiers || 1) : 0;
      if (modsPre.length >= minReq && modsPre.length > 0) {
        for (const mp of modsPre.slice(0, cat.max_modifiers || 1)) {
          pendente.modificadoresEscolhidos.push({
            modifier_id: mp.id,
            name: mp.name,
            preco: mp.price,
            quantity: 1
          });
        }
        pendente.indiceCategoria++;
        continue;
      }
      break;
    }
  }

  estado.aguardando = pendente;
  if (!pendente.varianteEscolhida) {
    return `Qual opção você prefere para *${pendente.produto_nome}*?\n\n${variantes
      .map(v => `• ${v.name}${v.price !== null ? ` (${dinheiro(v.price)})` : ""}`)
      .join("\n")}`;
  }
  const pergunta = perguntarCategoriaModificador(pendente);
  if (pergunta) return pergunta;
  return adicionarItemConfigurado(pendente, estado);
}

/* EXTRAÇÃO DE MÚLTIPLOS ITENS NA MESMA MENSAGEM + RECUPERAÇÃO ANTI-ESQUECIMENTO */
function ehPerguntaSobreCardapio(mensagem) {
  const raw = String(mensagem || "");
  const t = normalizarBusca(raw);
  return raw.includes("?") ||
    /\b(quanto custa|qual o valor|qual o preco|quanto ta|quanto e|o que vem|quais ingredientes|vem com|tem o que|quais sabores)\b/.test(t);
}

function extrairQuantidadeDoSegmento(segNorm) {
  const mNum = segNorm.match(/(?:^|\b)(\d{1,2})\s*(?:x\b|unidades?|pizzas?|lanches?|hamburgueres?|cocas?|guaranas?|latas?|sucos?|pasteis|pastel|porcoes?|porcao)?/);
  if (
    mNum &&
    Number(mNum[1]) >= 1 &&
    Number(mNum[1]) <= 20 &&
    !/^(2\s*litros|350|500|400|250|210|330|4\s+queijos|2\s+sabores|6\s+fatias|8\s+fatias|4\s+fatias|1\s+5\s+litro)/.test(mNum[0].trim())
  ) {
    return Number(mNum[1]);
  }
  if (/\b(duas|dois)\b/.test(segNorm) && !/\b(dois litros|dois sabores)\b/.test(segNorm)) return 2;
  if (/\btres\b/.test(segNorm)) return 3;
  if (/\bquatro\b/.test(segNorm) && !/\bquatro queijos\b/.test(segNorm)) return 4;
  return 1;
}

function extrairMultiplosItensDoTexto(mensagem, cardapio) {
  if (!mensagem || ehPerguntaSobreCardapio(mensagem)) return [];
  const produtos = produtosVisiveis(cardapio);
  if (!produtos.length) return [];

  const protegido = String(mensagem)
    .replace(/meia\s+([^,;\n]+?)\s+(?:e|com|\/)\s+meia\s+([^,;\n]+)/gi, "MEIA_COMP_$1_MEIA_SEP_$2")
    .replace(/chedder\s+e\s+bacon/gi, "chedder_e_bacon")
    .replace(/cheddar\s+e\s+bacon/gi, "cheddar_e_bacon")
    .replace(/presunto\s+e\s+queijo/gi, "presunto_e_queijo")
    .replace(/1\s+litro\s+e\s+meio/gi, "1_litro_e_meio");

  const partesBrutas = protegido
    .split(/(?:,|;|\+|\r?\n|\s+\be\b\s+|\s+\btamb[eé]m\b\s+)/i)
    .map(p =>
      p
        .replace(/MEIA_COMP_(.+?)_MEIA_SEP_(.+)/gi, "meia $1 e meia $2")
        .replace(/_e_/g, " e ")
        .replace(/1_litro_e_meio/g, "1 litro e meio")
        .trim()
    )
    .filter(p => p.length >= 3);

  const encontrados = [];
  for (const parte of partesBrutas) {
    const tParte = normalizarBusca(parte);
    const mMeia = tParte.match(/meia\s+([a-z0-9\s]+?)\s+(?:e\s+|com\s+|\/+\s*)?meia\s+([a-z0-9\s]+)/);
    if (mMeia) {
      encontrados.push({
        produto: "Pizza 2 Sabores",
        sabor2: `${mMeia[1].trim()} e ${mMeia[2].trim()}`,
        variante: parte,
        quantidade: extrairQuantidadeDoSegmento(tParte)
      });
      continue;
    }

    const mencionouPalavraPizza = /\bpizza\b/.test(tParte) && !/\bpastel\b/.test(tParte);
    const ordenados = [...produtos].sort((a, b) => {
      if (mencionouPalavraPizza) {
        const aEhP = ehPizza(a) ? 1 : 0;
        const bEhP = ehPizza(b) ? 1 : 0;
        if (aEhP !== bEhP) return bEhP - aEhP;
      }
      return b.nome.length - a.nome.length;
    });
    let prodAchado = null;
    for (const p of ordenados) {
      const pNorm = normalizarBusca(p.nome);
      const pSemPizza = pNorm.replace(/^pizza\s+/, "");
      if (
        tParte.includes(pNorm) ||
        (pSemPizza.length >= 5 && new RegExp(`\\b${pSemPizza.replace(/\s+/g, "\\s+")}\\b`).test(tParte))
      ) {
        prodAchado = p;
        break;
      }
    }

    if (!prodAchado && /\bcoca\b/.test(tParte) && /\b2\s*litros\b/.test(tParte) && !/\bzero\b/.test(tParte)) {
      prodAchado = produtos.find(p => /coca.*2/i.test(p.nome)) || null;
    }
    if (!prodAchado && /\bcoca\b/.test(tParte) && /\b(lata|350)\b/.test(tParte)) {
      prodAchado = produtos.find(p => /\bzero\b/.test(tParte) ? /coca.*zero/i.test(p.nome) : /coca.*lata\s*350/i.test(p.nome)) || null;
    }
    if (!prodAchado && /\bguarana\b/.test(tParte)) {
      prodAchado = produtos.find(p => /guarana/i.test(normalizarBusca(p.nome))) || null;
    }
    if (!prodAchado && /\bsuco\b/.test(tParte) && /\blaranja\b/.test(tParte)) {
      prodAchado = produtos.find(p => /laranja/i.test(normalizarBusca(p.nome))) || null;
    }

    if (prodAchado) {
      const mSem = parte.match(/\b(sem\s+(?!borda|molho)[a-záàâãéêíóôõúç\s]+)/i);
      encontrados.push({
        produto: prodAchado.nome,
        variante: parte,
        quantidade: extrairQuantidadeDoSegmento(tParte),
        observacao: mSem ? mSem[1].trim() : ""
      });
      continue;
    }

    const bebFixa = localizarBebidaFixa(tParte);
    if (bebFixa) {
      encontrados.push({
        produto: bebFixa.grupo.nome,
        variante: bebFixa.variante?.name || parte,
        quantidade: extrairQuantidadeDoSegmento(tParte)
      });
    }
  }
  return encontrados;
}

async function processarListaDeProdutos(lista, estado, env, cardapio) {
  if (!lista?.length) {
    return "Pode me dizer qual produto ou bebida você gostaria de pedir?";
  }
  let ultimaResposta = "";
  let pendenteAguardando = null;
  let perguntaPendenteTexto = "";

  for (let i = 0; i < lista.length; i++) {
    const itemReq = lista[i];
    if (!itemReq?.produto) continue;
    estado.aguardando = null;
    const r = await adicionarProduto(itemReq, estado, env, cardapio);
    if (estado.aguardando?.tipo === "configurar_produto") {
      if (!pendenteAguardando) {
        pendenteAguardando = JSON.parse(JSON.stringify(estado.aguardando));
        perguntaPendenteTexto = r;
      } else {
        pendenteAguardando.filaProximosItens ||= [];
        pendenteAguardando.filaProximosItens.push(itemReq);
      }
      estado.aguardando = null;
    } else {
      ultimaResposta = r;
    }
  }

  if (pendenteAguardando) {
    estado.aguardando = pendenteAguardando;
    const jaAnotados = estado.itens.length > 0 ? `${montarBlocoCarrinhoAtual(estado)}\n\n` : "";
    return `${jaAnotados}${perguntaPendenteTexto}`;
  }
  return ultimaResposta || montarBlocoCarrinhoAtual(estado);
}

async function recuperarItensDoHistoricoSeVazio(estado, env, cardapio) {
  if ((estado.itens || []).length > 0 || estado.aguardando?.tipo === "configurar_produto") {
    return;
  }
  const mensagensUsuario = (estado.historicoIA || [])
    .filter(h => h.role === "user" && h.text)
    .map(h => h.text);

  for (const msgAntiga of mensagensUsuario) {
    const extraidos = extrairMultiplosItensDoTexto(msgAntiga, cardapio);
    if (extraidos.length > 0) {
      await processarListaDeProdutos(extraidos, estado, env, cardapio);
      if ((estado.itens || []).length > 0 || estado.aguardando?.tipo === "configurar_produto") {
        break;
      }
    }
  }
}

/* RESUMO E ENVIO DO PEDIDO / ADIÇÃO DO SITE */
function resumoAdicaoSite(estado, final = false) {
  const subAdicional = subtotalItens(estado.itens || []);
  const totalAnterior = Number(estado.pedidoSite?.total || 0);
  const novoTotal = Math.round((totalAnterior + subAdicional) * 100) / 100;
  const ref = estado.pedidoSite?.codigo ? ` #${estado.pedidoSite.codigo}` : "";

  let resposta = `➕ *ADIÇÃO AO PEDIDO DO SITE${ref}*\n\n`;
  for (const item of estado.itens || []) {
    resposta += `${item.quantidade}x ${item.nome}`;
    if (item.variant_name) resposta += ` (${item.variant_name})`;
    resposta += "\n";
    if (item.precoUnitario !== null) {
      resposta += `${dinheiro(item.precoUnitario * item.quantidade)}\n`;
    }
    for (const m of item.modificadores || []) {
      resposta += `+ ${m.name}${m.preco ? ` (${dinheiro(m.preco)})` : ""}\n`;
    }
    if (item.observacao) resposta += `Obs.: ${item.observacao}\n`;
    resposta += "\n";
  }

  resposta += `Valor adicional: *${dinheiro(subAdicional)}*\n`;
  resposta += `Taxa de entrega extra: *R$ 0,00* (enviado junto com o pedido do site)\n`;
  if (totalAnterior > 0) {
    resposta += `Total anterior no site: ${dinheiro(totalAnterior)}\n`;
    resposta += `*NOVO TOTAL GERAL: ${dinheiro(novoTotal)}*\n\n`;
  } else {
    resposta += `*TOTAL DA ADIÇÃO: ${dinheiro(subAdicional)}*\n\n`;
  }

  const nome = estado.nome || estado.pedidoSite?.nome || "";
  const pagamento = estado.pagamento || estado.pedidoSite?.pagamento || "";
  if (nome) resposta += `Cliente: ${nome}\n`;
  if (pagamento) resposta += `Pagamento: ${pagamento}\n`;

  if (pagamento === "Dinheiro") {
    if (estado.precisaTroco === false) {
      resposta += "Troco: Não precisa\n";
    } else if (estado.precisaTroco === true && estado.valorPagoDinheiro !== null) {
      resposta += `Pagamento em dinheiro: ${dinheiro(estado.valorPagoDinheiro)}\n`;
      resposta += `Troco atualizado: ${dinheiro(estado.valorTroco)}\n`;
    }
  }
  if (estado.observacoes?.length) {
    resposta += `Observações: ${estado.observacoes.join(" | ")}\n`;
  }
  if (!final) {
    resposta += "\n*Posso confirmar e incluir esses itens no seu pedido do site?*";
  }
  return resposta;
}

function verificarBloqueioSemItens(estado) {
  if (estado.aguardando?.tipo === "configurar_produto") {
    const ag = estado.aguardando;
    if (ag.etapa === "variante") {
      return `Anotei seus dados! Antes de fecharmos o resumo, confirme qual opção você prefere para *${ag.produto_nome}*:\n\n${(ag.variantes || [])
        .map(v => `• ${v.name}${v.price !== null ? ` (${dinheiro(v.price)})` : ""}`)
        .join("\n")}`;
    }
    const pergMod = perguntarCategoriaModificador(ag);
    if (pergMod) return `Anotei seus dados! Antes de fecharmos o resumo:\n\n${pergMod}`;
  }

  if (!(estado.itens || []).length || subtotalItens(estado.itens) <= 0) {
    estado.etapa = "conversa";
    if (estado.aguardando?.tipo !== "configurar_produto") estado.aguardando = null;
    return "Seus dados de entrega e pagamento já ficaram salvos aqui! 😊\n\nPorém ainda não tenho os produtos registrados no pedido. Pode me confirmar *quais produtos (e tamanhos)* você deseja pedir para eu montar o resumo com os valores certinhos?";
  }
  return null;
}

function resumoPedido(estado, final = false) {
  const bloqueio = verificarBloqueioSemItens(estado);
  if (bloqueio && !final) return bloqueio;

  recalcularTrocoSeNecessario(estado);

  if (estado.modoAdicaoSite && estado.pedidoSite?.recebido) {
    return resumoAdicaoSite(estado, final);
  }
  let subtotal = 0;
  let resposta = "📋 *RESUMO DO PEDIDO*\n\n";
  for (const item of estado.itens || []) {
    const modsVisiveis = (item.modificadores || []).filter(
      m => !/^(sem borda|nao gosto de molho|maionese comum|m m)$/i.test(limpar(m.name))
    );
    const rotuloTamOuVar = [
      item.variant_name,
      ...modsVisiveis
        .filter(m => /fatias|grande|media|pequena|meia /i.test(m.name))
        .map(m => limparAsteriscos(m.name))
    ].filter(Boolean).join(", ");

    resposta += `• *${item.quantidade}x ${item.nome}*`;
    if (rotuloTamOuVar) resposta += ` (${rotuloTamOuVar})`;
    if (item.precoUnitario === null) {
      resposta += " — Preço a confirmar\n";
    } else {
      const total = item.precoUnitario * item.quantidade;
      subtotal += total;
      resposta += ` — *${dinheiro(total)}*\n`;
    }
    for (const m of modsVisiveis) {
      if (/fatias|grande|media|pequena|meia /i.test(m.name)) continue;
      resposta += `  + ${limparAsteriscos(m.name)}${m.preco && m.preco > 0 ? ` (${dinheiro(m.preco)})` : ""}\n`;
    }
    if (item.observacao) {
      resposta += `  _Obs.: ${item.observacao}_\n`;
    }
  }
  resposta += `\nSubtotal: ${dinheiro(subtotal)}\n`;
  let total = subtotal;
  if (estado.servico === "DELIVERY") {
    if (estado.taxaPendente) {
      resposta += "Entrega: a calcular (nossa equipe informa o valor)\n";
    } else {
      resposta += `Entrega: ${dinheiro(estado.taxaEntrega)}\n`;
      total += Number(estado.taxaEntrega || 0);
    }
  } else {
    resposta += "Retirada no balcão: R$ 0,00\n";
  }
  resposta += estado.taxaPendente
    ? `*TOTAL (sem a entrega): ${dinheiro(total)}*\n\n`
    : `*TOTAL: ${dinheiro(total)}*\n\n`;
  resposta += `Nome: ${estado.nome || ""}\n`;
  resposta += `Telefone: ${estado.telefonePedido || ""}\n`;
  if (estado.endereco) resposta += `Endereço: ${estado.endereco}\n`;
  resposta += `Pagamento: ${estado.pagamento || ""}\n`;
  if (estado.pagamento === "Dinheiro") {
    if (estado.precisaTroco === false) {
      resposta += "Troco: Não precisa\n";
    } else if (estado.precisaTroco === true && estado.valorPagoDinheiro !== null) {
      const trocoExato = Math.max(0, Math.round((estado.valorPagoDinheiro - total) * 100) / 100);
      estado.valorTroco = trocoExato;
      resposta += `Pagamento em dinheiro: ${dinheiro(estado.valorPagoDinheiro)}\n`;
      resposta += `Troco: ${dinheiro(trocoExato)}\n`;
    }
  }
  if (estado.observacoes?.length) {
    resposta += `Observações: ${estado.observacoes.join(" | ")}\n`;
  }
  if (estado.pagamento === "Pix") {
    resposta += "\nApós realizar o pagamento via Pix, envie o comprovante por aqui, por favor.\n";
  }
  if (!final) resposta += "\n*Posso confirmar e enviar seu pedido?*";
  return resposta;
}

async function enviarAdicaoPedidoSite(estado, env, kv, chave) {
  if (!estado.itens.length) throw new Error("Nenhum item adicional selecionado.");
  const ps = estado.pedidoSite;
  if (!ps.olaOrderId && env?.OLA_CLICK_TOKEN) {
    await sincronizarPedidoSiteComOlaClick(ps, env);
  }

  const combosValidos = estado.itens.filter(i => i.combo?.variant_id).map(i => i.combo);
  const bebidasSemCombo = estado.itens.filter(i => !i.combo?.variant_id);
  const subAdicional = subtotalItens(estado.itens);
  const totalAnterior = Number(ps.total || 0);
  const novoTotalGeral = Math.round((totalAnterior + subAdicional) * 100) / 100;

  const descricaoItens = estado.itens
    .map(i => `${i.quantidade}x ${i.nome}${i.variant_name ? ` (${i.variant_name})` : ""}${i.modificadores?.length ? ` [${i.modificadores.map(m => m.name).join(", ")}]` : ""} - ${dinheiro((i.precoUnitario || 0) * i.quantidade)}${i.observacao ? ` (${i.observacao})` : ""}`)
    .join(" | ");

  if (ps.olaOrderId && combosValidos.length === estado.itens.length) {
    try {
      await ola("POST", `/orders/${ps.olaOrderId}/combos`, env, { combos: combosValidos });
      try {
        await ola("PATCH", `/orders/${ps.olaOrderId}`, env, {
          comment: `➕ ADICIONADO PELO WHATSAPP: ${descricaoItens} | Novo Total: ${dinheiro(novoTotalGeral)}`
        });
      } catch {}
      return {
        numero: ps.codigo || ps.dailyNumber || ps.publicId || ps.olaOrderId,
        adicionadoDireto: true
      };
    } catch (err) {
      console.info("Criando comanda complementar vinculada ao pedido do site:", String(err?.message || err));
    }
  }

  const idempKey = crypto.randomUUID();
  const nomeCliente = estado.nome || ps.nome || "Cliente Site";
  const telefoneCliente = estado.telefonePedido || ps.telefone || "Informado no pedido do site";
  const servico = estado.servico || ps.servico || "DELIVERY";
  const pagamento = estado.pagamento || ps.pagamento || "Mesmo do pedido do site";
  const endereco = estado.endereco || ps.endereco || "";
  const refPedido = ps.codigo ? `#${ps.codigo}` : (ps.publicId || "feito pelo site");

  const comentarioComplemento = [
    `⚠️ ADICIONAR JUNTO AO PEDIDO DO SITE (${refPedido})! NÃO COBRAR NOVA ENTREGA!`,
    `Cliente: ${nomeCliente}`,
    `Telefone: ${telefoneCliente}`,
    endereco ? `Endereço (mesmo do site): ${endereco}` : "",
    `Pagamento: ${pagamento}`,
    `Itens adicionados agora: ${descricaoItens}`,
    bebidasSemCombo.length
      ? `🥤 ATENÇÃO BEBIDAS INCLUSAS: ${bebidasSemCombo.map(b => `${b.quantidade}x ${b.nome} (${b.variant_name}) - ${dinheiro((b.precoUnitario || 0) * b.quantidade)}`).join(", ")}`
      : "",
    ...estado.itens.filter(i => i.observacao).map(i => i.observacao),
    ...(estado.observacoes || []).map(o => `📝 Obs.: ${o}`),
    `Valor adicional: ${dinheiro(subAdicional)}`,
    totalAnterior > 0
      ? `Total do pedido do site (${refPedido}): ${dinheiro(totalAnterior)} | NOVO TOTAL GERAL: ${dinheiro(novoTotalGeral)}`
      : "",
    pagamento === "Dinheiro" && estado.precisaTroco && estado.valorPagoDinheiro
      ? `Troco para: ${dinheiro(estado.valorPagoDinheiro)} | Troco atualizado: ${dinheiro(estado.valorTroco)}`
      : ""
  ].filter(Boolean).join("\n");

  const pedidoCriado = await ola("POST", "/orders", env, {
    service_type: servico,
    status: combosValidos.length ? "INITIATED" : "PENDING",
    ...(servico === "DELIVERY" ? { delivery_price: 0 } : {}),
    order_title: `➕ ADICIONAL SITE ${refPedido} - ${nomeCliente}`.slice(0, 80),
    comment: comentarioComplemento
  }, idempKey);

  if (!pedidoCriado?.id) throw new Error("OlaClick não retornou o ID da comanda complementar.");

  let numeroGerado = pedidoCriado.daily_number || pedidoCriado.public_id || pedidoCriado.id;
  if (combosValidos.length) {
    await ola("POST", `/orders/${pedidoCriado.id}/combos`, env, { combos: combosValidos });
    const confirmado = await ola("PATCH", `/orders/${pedidoCriado.id}/status`, env, { status: "PENDING" });
    numeroGerado = confirmado?.daily_number || numeroGerado;
  }

  await salvarEstado(kv, chave, estado);
  return { numero: numeroGerado, adicionadoDireto: false };
}

async function enviarPedido(estado, env, kv, chave) {
  if (!estado.itens.length) throw new Error("Pedido sem produtos.");
  if (!estado.telefonePedido) {
    throw new Error("Telefone do cliente não informado.");
  }
  const taxa = estado.servico === "DELIVERY"
    ? (estado.taxaPendente ? 0 : estado.taxaEntrega)
    : 0;
  if (estado.servico === "DELIVERY" && (taxa === null || taxa === undefined)) {
    throw new Error("Taxa de entrega não calculada.");
  }
  if (!estado.idempotencyKey) {
    estado.idempotencyKey = crypto.randomUUID();
    await salvarEstado(kv, chave, estado);
  }

  const combosValidos = estado.itens.filter(i => i.combo?.variant_id).map(i => i.combo);
  const bebidasSemCombo = estado.itens.filter(i => !i.combo?.variant_id);

  const comentario = [
    `Cliente: ${estado.nome}`,
    `Telefone: ${estado.telefonePedido}`,
    `Pagamento: ${estado.pagamento}`,
    estado.endereco ? `Endereço: ${estado.endereco}` : "",
    ...estado.itens.filter(i => i.observacao).map(i => i.observacao),
    bebidasSemCombo.length
      ? `🥤 BEBIDAS INCLUÍDAS NO PEDIDO (somar na comanda): ${bebidasSemCombo.map(b => `${b.quantidade}x ${b.nome}${b.variant_name ? ` (${b.variant_name})` : ""} - ${dinheiro((b.precoUnitario || 0) * b.quantidade)}`).join(", ")} | Total geral c/ bebidas: ${dinheiro(totalPedido(estado))}`
      : "",
    ...(estado.observacoes || []).map(o => `📝 Obs.: ${o}`),
    estado.taxaPendente
      ? "⚠️ ENTREGA NA ROÇA: TAXA A CALCULAR. Pedido enviado com taxa R$ 0,00. Informar o valor ao cliente e cobrar a taxa."
      : "",
    estado.localizacaoCliente
      ? `Localização GPS: ${estado.localizacaoCliente.latitude}, ${estado.localizacaoCliente.longitude}`
      : "",
    estado.distanciaEntregaKm !== null
      ? `Distância calculada pela rota: ${estado.distanciaEntregaKm.toFixed(2)} km`
      : "",
    estado.pagamento === "Dinheiro" && estado.precisaTroco
      ? `Troco para: ${dinheiro(estado.valorPagoDinheiro)}`
      : "",
    estado.pagamento === "Dinheiro" && estado.precisaTroco
      ? `Troco calculado: ${dinheiro(estado.valorTroco)}`
      : "",
    "Pedido recebido pelo atendimento virtual da KiDelícia."
  ].filter(Boolean).join("\n");

  let pedido;
  if (estado.pedidoId) {
    pedido = { id: estado.pedidoId };
  } else {
    pedido = await ola("POST", "/orders", env, {
      service_type: estado.servico,
      status: combosValidos.length ? "INITIATED" : "PENDING",
      ...(estado.servico === "DELIVERY" ? { delivery_price: taxa } : {}),
      order_title: `WhatsApp - ${estado.nome}`,
      comment: comentario
    }, estado.idempotencyKey);
    if (!pedido?.id) throw new Error("OlaClick não retornou o ID do pedido.");
    estado.pedidoId = pedido.id;
    await salvarEstado(kv, chave, estado);
  }

  if (!estado.itensEnviados) {
    if (combosValidos.length) {
      await ola("POST", `/orders/${pedido.id}/combos`, env, { combos: combosValidos });
    }
    estado.itensEnviados = true;
    await salvarEstado(kv, chave, estado);
  }

  if (!estado.pedidoConfirmado) {
    if (combosValidos.length) {
      const confirmado = await ola("PATCH", `/orders/${pedido.id}/status`, env, { status: "PENDING" });
      estado.numeroPedido = confirmado?.daily_number || pedido?.daily_number || pedido.id;
    } else {
      estado.numeroPedido = pedido?.daily_number || pedido?.public_id || pedido.id;
    }
    estado.pedidoConfirmado = true;
    await salvarEstado(kv, chave, estado);
  }
  return estado.numeroPedido;
}

/* FLUXO INTELIGENTE DE FINALIZAÇÃO */
function detectarPagamento(mensagem) {
  const t = limpar(mensagem);
  if (/\bpix\b/.test(t)) return "Pix";
  if (/dinheiro|especie|\bcash\b/.test(t)) return "Dinheiro";
  if (/cartao|credito|debito|maquininha|maquina/.test(t)) return "Cartão";
  return null;
}

function aplicarPagamento(estado, pagamento) {
  estado.pagamento = pagamento;
  const bloqueio = verificarBloqueioSemItens(estado);
  if (bloqueio) return bloqueio;

  estado.etapa = "confirmar";
  estado.precisaTroco = null;
  estado.valorPagoDinheiro = null;
  estado.valorTroco = null;
  if (pagamento === "Pix") {
    const valorPix = estado.modoAdicaoSite && estado.pedidoSite?.recebido
      ? subtotalItens(estado.itens)
      : totalPedido(estado);
    return mensagemDadosPix(valorPix) + "\n\n" + resumoPedido(estado);
  }
  if (pagamento === "Dinheiro") {
    estado.aguardando = { tipo: "perguntar_troco" };
    return `O total do seu pedido deu *${dinheiro(totalPedido(estado))}*. Vai precisar de troco? Se sim, para qual valor será o pagamento?`;
  }
  return resumoPedido(estado);
}

function avancarFluxoFinalizacao(estado) {
  const bloqueio = verificarBloqueioSemItens(estado);
  if (bloqueio) return bloqueio;

  estado.aguardando = null;

  if (estado.modoAdicaoSite && estado.pedidoSite?.recebido) {
    const ps = estado.pedidoSite;
    if (!estado.nome && ps.nome) estado.nome = ps.nome;
    if (!estado.servico && ps.servico) estado.servico = ps.servico;
    if (!estado.endereco && ps.endereco) estado.endereco = ps.endereco;
    if (!estado.telefonePedido && ps.telefone) estado.telefonePedido = ps.telefone;
    if (!estado.pagamento && ps.pagamento) estado.pagamento = ps.pagamento;

    if (!estado.nome) {
      estado.etapa = "nome";
      return "Qual nome você informou no pedido do site para vincularmos os itens?";
    }
    if (!estado.pagamento) {
      estado.etapa = "pagamento";
      return "Como deseja pagar esses itens adicionais: *Pix*, *dinheiro* ou *cartão*?";
    }
    if (estado.pagamento === "Dinheiro" && estado.precisaTroco === null) {
      estado.etapa = "confirmar";
      estado.aguardando = { tipo: "perguntar_troco" };
      return `Com essa adição, o total geral fica em *${dinheiro(totalPedido(estado))}*. Vai precisar de troco? Se sim, para qual valor?`;
    }
    estado.etapa = "confirmar";
    if (estado.pagamento === "Pix") {
      return mensagemDadosPix(subtotalItens(estado.itens)) + "\n\n" + resumoAdicaoSite(estado);
    }
    return resumoAdicaoSite(estado);
  }

  if (estado.taxaPendente && !estado.servico) estado.servico = "DELIVERY";
  if (!estado.servico) {
    estado.etapa = "servico";
    estado.aguardando = { tipo: "escolher_servico" };
    return "Perfeito! Você prefere receber por *delivery* ou retirar no balcão?";
  }
  if (!estado.nome) {
    estado.etapa = "nome";
    return estado.servico === "DELIVERY" ? "Qual é o nome de quem vai receber?" : "Qual é o seu nome?";
  }
  if (estado.servico === "DELIVERY" && !estado.endereco) {
    estado.etapa = "endereco";
    return "Qual é o endereço completo para entrega, com rua, número e bairro?";
  }
  if (!estado.telefonePedido) {
    estado.etapa = "telefone";
    return "Agora, digite seu número de telefone com DDD. Exemplo: (33) 99999-9999.";
  }
  if (!estado.pagamento) {
    estado.etapa = "pagamento";
    return "Como deseja pagar: *Pix*, *dinheiro* ou *cartão*?";
  }
  if (estado.pagamento === "Dinheiro" && estado.precisaTroco === null) {
    estado.etapa = "confirmar";
    estado.aguardando = { tipo: "perguntar_troco" };
    return "Vai precisar de troco? Se sim, para qual valor será o pagamento?";
  }
  estado.etapa = "confirmar";
  return resumoPedido(estado);
}

function pareceDuvida(mensagem) {
  const raw = String(mensagem || "");
  const t = limpar(raw);
  return raw.includes("?") ||
    /^(qual|quais|quanto|quanta|quando|como|onde|voces|vcs|posso|que horas|tem |essa |esse |vem )\b/.test(t);
}

function confirmouPedido(mensagem) {
  const t = limpar(mensagem);
  if (/\bnao\b/.test(t)) return false;
  return respostaSim(mensagem) ||
    /^(pode enviar|pode confirmar|ja pode confirmar|pode incluir|confirmo|confirmar|confirma|confirmado|isso|isso mesmo|ok|okay|certo|fechado|fechou|manda ver|beleza|blz|positivo|ta bom|ta certo|tudo certo|quero confirmar|sim por favor|sim pode|pode sim)$/.test(t) ||
    /\b(confirm|pode incluir|pode adicionar)\b/.test(t);
}

async function finalizarPedido(estado, env, kv, chave) {
  if (!estado.itens.length) {
    return "Seu pedido ainda não tem produtos selecionados. O que deseja pedir?";
  }

  if (estado.modoAdicaoSite && estado.pedidoSite?.recebido) {
    const ps = estado.pedidoSite;
    if (!estado.nome && !ps.nome) {
      estado.etapa = "nome";
      return "Qual nome você colocou no pedido do site para vincularmos os itens?";
    }
    if (!estado.pagamento && !ps.pagamento) {
      estado.etapa = "pagamento";
      return "Como deseja pagar esses itens adicionais: *Pix*, *dinheiro* ou *cartão*?";
    }
    const pagEfetivo = estado.pagamento || ps.pagamento;
    if (pagEfetivo === "Dinheiro" && estado.precisaTroco === null) {
      estado.aguardando = { tipo: "perguntar_troco" };
      return "Vai precisar de troco para o pagamento em dinheiro? Se sim, para qual valor?";
    }

    const resumoFinalAdicao = resumoAdicaoSite(estado, true);
    const subAdic = subtotalItens(estado.itens);
    const totalAnt = Number(ps.total || 0);
    const novoTotalGeral = Math.round((totalAnt + subAdic) * 100) / 100;

    let resultadoEnvio;
    try {
      resultadoEnvio = await enviarAdicaoPedidoSite(estado, env, kv, chave);
    } catch (erro) {
      console.error("ERRO AO ENVIAR ADIÇÃO DO SITE:", String(erro?.message || erro));
      return "Tive uma oscilação rápida ao registrar sua adição no sistema da loja, mas seus itens estão salvos aqui. Responda *sim* novamente para eu concluir!";
    }

    ps.itensAdicionados ||= [];
    for (const item of estado.itens) {
      ps.itensAdicionados.push({
        nome: item.nome,
        variante: item.variant_name || (item.modificadores || []).map(m => m.name).join(", "),
        quantidade: item.quantidade,
        subtotal: Math.round((item.precoUnitario || 0) * item.quantidade * 100) / 100,
        em: new Date().toISOString(),
        numeroComplemento: String(resultadoEnvio.numero)
      });
    }
    ps.total = novoTotalGeral;

    estado.itens = [];
    estado.modoAdicaoSite = false;
    estado.etapa = "conversa";
    estado.aguardando = null;
    estado.precisaTroco = null;
    estado.valorPagoDinheiro = null;
    estado.valorTroco = null;

    return `Inclusão confirmada com sucesso no seu pedido do site! 🍕🧡\n\n` +
      (resultadoEnvio.adicionadoDireto
        ? `Pedido atualizado: *#${resultadoEnvio.numero}*\n\n`
        : `Comanda complementar vinculada: *#${resultadoEnvio.numero}* (será entregue junto com seu pedido do site, sem nova taxa de entrega)\n\n`) +
      `${resumoFinalAdicao}\n` +
      `Obrigado por escolher a KiDelícia!`;
  }

  if (!estado.servico || !estado.nome || (estado.servico === "DELIVERY" && !estado.endereco) || !estado.telefonePedido || !estado.pagamento) {
    return avancarFluxoFinalizacao(estado);
  }
  if (estado.pagamento === "Dinheiro" && estado.precisaTroco === null) {
    estado.aguardando = { tipo: "perguntar_troco" };
    return "Vai precisar de troco? Se sim, para qual valor será o pagamento?";
  }

  try {
    await enviarPedido(estado, env, kv, chave);
  } catch (erro) {
    console.error("ERRO AO ENVIAR PEDIDO:", String(erro?.message || erro));
    return "Tive um problema para enviar seu pedido para a loja agora, mas seus dados estão salvos. Responda *sim* novamente em instantes para eu tentar de novo.";
  }

  const resumoFinal = resumoPedido(estado, true);
  estado.pedidoSite = {
    recebido: true,
    em: new Date().toISOString(),
    resumo: resumoFinal,
    codigo: String(estado.numeroPedido || ""),
    olaOrderId: String(estado.pedidoId || ""),
    publicId: "",
    dailyNumber: String(estado.numeroPedido || ""),
    nome: estado.nome,
    telefone: estado.telefonePedido,
    endereco: estado.endereco,
    servico: estado.servico,
    pagamento: estado.pagamento,
    subtotal: subtotalItens(estado.itens),
    taxaEntrega: estado.taxaEntrega,
    totalOriginal: totalPedido(estado),
    total: totalPedido(estado),
    itensTexto: estado.itens.map(i => `${i.quantidade}x ${i.nome} (${i.variant_name})`),
    itensAdicionados: []
  };

  estado.etapa = "pedido_finalizado";
  estado.aguardando = null;
  return `Pedido confirmado com sucesso! 🍕🧡\n\n` +
    `Número do pedido: *${estado.numeroPedido}*\n\n` +
    `${resumoFinal}\n\n` +
    (estado.taxaPendente
      ? "A taxa de entrega da sua região será informada pela nossa equipe.\n\n"
      : "") +
    "Obrigado por escolher a KiDelícia!";
}

async function iniciarServico(estado, servico, env) {
  if (estado.aguardando?.tipo !== "configurar_produto") {
    estado.aguardando = null;
  }
  if (servico === "DELIVERY") {
    estado.servico = "DELIVERY";
    if (!estado.taxaPendente && estado.taxaEntrega === null) {
      try {
        estado.taxaEntrega = await obterTaxaEntrega(env);
      } catch (erro) {
        console.error("ERRO TAXA ENTREGA:", String(erro?.message || erro));
        estado.taxaEntrega = null;
        estado.atendimentoHumano = true;
        estado.motivoHumano = "taxa";
        return "Para entrega, nossa equipe precisa confirmar a taxa da sua região. Por favor, aguarde o atendimento de um atendente.";
      }
    }
    return avancarFluxoFinalizacao(estado);
  }
  estado.servico = "TAKEAWAY";
  estado.taxaEntrega = 0;
  estado.taxaPendente = false;
  return avancarFluxoFinalizacao(estado);
}

/* RECLAMAÇÕES E ATENDIMENTO HUMANO */
function ehReclamacao(mensagem) {
  const t = limpar(mensagem);
  return /reclam|pessim|horrivel|absurdo|inaceitavel|descaso|desrespeit|insatisf|decepcion|nao gostei|ainda nao chegou|nao chegou|cade (o )?(meu )?(pedido|lanche|pizza)|ta demorando|esta demorando|demorou demais|demorou muito|atrasad|atrasou|faltou|faltando|estorno|reembolso|devolu|dinheiro de volta|cobraram|cobrado a mais|troco errado|estragad|azedo|(veio|chegou) (frio|fria|cru|crua|queimad|errad|sem|faltando)|(pizza|lanche|massa|comida) (fria|frio|crua|cru|queimada|queimado)|cabelo n[oa]|(veio|chegou|mandaram|entregaram|trouxeram|pedido|lanche|pizza|sabor|item).{0,20}errad|nao veio|ninguem (me )?respond|ninguem atende|to esperando|estou esperando|esperando (ate agora|faz|ha)|faz (uma|1|duas|2|tres|3) hora|mais de (uma|1) hora|esqueceram|vem ou nao|vai chegar ou|cade (a |o )?(entrega|motoboy|entregador|minha|meu)|veio errad|errado o pedido|pedido errado|frio demais|gelad[oa]|mal feit|sem sabor|passou do ponto|duro|queimad|cru\b|crua\b|nojo|bicho|barata|mosca|passei mal|intoxica|cobrou errado|cobrou a mais|cobraram errado|valor errado|cancela(r)? (o |meu )?pedido|quero (meu dinheiro|cancelar)|procon|nunca mais (peco|compro)|vergonha|falta de respeito/.test(t);
}

function respostaReclamacaoInicio() {
  return "Sentimos muito pelo transtorno! 😔 Pode nos contar o que aconteceu? Se tiver uma foto, pode enviar por aqui. Vamos encaminhar para a nossa equipe resolver.";
}

function respostaReclamacaoRegistrada() {
  return "Obrigado por nos contar. Registramos sua mensagem e nossa equipe entrará em contato o quanto antes para resolver. 🧡";
}

function mensagemHumano(estado) {
  if (estado.motivoHumano === "reclamacao") {
    return "Sua mensagem já foi registrada. Nossa equipe foi avisada e vai falar com você em breve. 🧡";
  }
  if (estado.motivoHumano === "taxa") {
    return "Nossa equipe precisa confirmar a taxa de entrega da sua região. Por favor, aguarde o atendimento de um atendente.";
  }
  return "Sua localização foi recebida. Nossa equipe precisa verificar manualmente a taxa de entrega da sua região. Por favor, aguarde o atendimento de um atendente.";
}

function registrarReclamacao(estado, texto) {
  estado.reclamacoes ||= [];
  estado.reclamacoes.push({
    texto: String(texto || "").slice(0, 500),
    em: new Date().toISOString()
  });
  estado.aguardando = null;
  estado.atendimentoHumano = true;
  estado.motivoHumano = "reclamacao";
}

function perguntaPendente(estado) {
  const ag = estado.aguardando;
  if (ag?.tipo === "configurar_produto") {
    if (ag.etapa === "variante") {
      return `Qual opção você prefere para *${ag.produto_nome}*?\n\n${(ag.variantes || [])
        .map(v => `• ${v.name}${v.price !== null ? ` (${dinheiro(v.price)})` : ""}`)
        .join("\n")}`;
    }
    if (ag.etapa === "modificadores") return perguntarCategoriaModificador(ag);
    return null;
  }
  if (ag?.tipo === "mais_produtos") {
    return estado.modoAdicaoSite && estado.pedidoSite?.recebido
      ? "Deseja adicionar mais algum item ou já posso confirmar essa inclusão no seu pedido do site?"
      : "Deseja acrescentar mais alguma coisa ao pedido?";
  }
  if (ag?.tipo === "escolher_servico") return "Você prefere *delivery* ou *retirada no balcão*?";
  if (ag?.tipo === "perguntar_troco") return "Vai precisar de troco? Se sim, para qual valor será o pagamento?";
  if (ag?.tipo === "informar_valor_troco") return "Para quanto você vai precisar de troco? Exemplo: R$ 100,00.";
  if (ag?.tipo === "ver_pizzas_doces") return "Deseja ver também as *pizzas doces*?";
  if (ag) return null;
  if (estado.etapa === "conversa" && (estado.itens || []).length > 0) {
    estado.aguardando = { tipo: "mais_produtos" };
    return estado.modoAdicaoSite && estado.pedidoSite?.recebido
      ? "Deseja adicionar mais algum item ou já posso confirmar essa inclusão no seu pedido do site?"
      : "Deseja acrescentar mais alguma coisa ao pedido?";
  }
  if (estado.etapa === "servico") return "Você prefere *delivery* ou *retirada no balcão*?";
  if (estado.etapa === "nome") {
    return estado.servico === "DELIVERY" ? "Qual é o nome de quem vai receber?" : "Qual é o seu nome?";
  }
  if (estado.etapa === "endereco") return "Qual é o endereço completo para entrega, com rua, número e bairro?";
  if (estado.etapa === "telefone") return "Digite seu número de telefone com DDD. Exemplo: (33) 99999-9999.";
  if (estado.etapa === "pagamento") return "Como deseja pagar: *Pix*, *dinheiro* ou *cartão*?";
  if (estado.etapa === "confirmar") {
    return estado.modoAdicaoSite && estado.pedidoSite?.recebido
      ? "*Posso confirmar e incluir esses itens no seu pedido do site?*"
      : "*Posso confirmar e enviar seu pedido?*";
  }
  return null;
}

function continuarAposLocalizacao(estado) {
  estado.taxaPendente = true;
  estado.servico = "DELIVERY";
  estado.taxaEntrega = null;
  estado.aguardando = null;
  estado.atendimentoHumano = false;
  const intro = "Recebemos sua localização! 📍 A taxa de entrega da sua região será calculada pela nossa equipe e informada a você. Vamos continuar com seu pedido! 😊\n\n";
  if (estado.etapa === "conversa") {
    if (!(estado.itens || []).length) return intro + "O que você gostaria de pedir?";
    estado.aguardando = { tipo: "mais_produtos" };
    return intro + "Deseja acrescentar mais alguma coisa ao pedido?";
  }
  return intro + avancarFluxoFinalizacao(estado);
}

/* INTENÇÕES DIRETAS */
function pediuSite(mensagem) {
  const t = limpar(mensagem);
  return /^(1|site|link|manda o site|quero o site|me manda o link|manda o link|pedido pelo site|fazer pedido pelo site|qual o site|qual e o site)$/.test(t);
}

function pediuAtendimentoVirtual(mensagem) {
  const t = limpar(mensagem);
  return /^(2|atendimento virtual|quero atendimento virtual|conversar pelo whatsapp|quero conversar|continuar conversa|fazer pedido por aqui|pedir por aqui)$/.test(t);
}

function pediuCardapioCompleto(mensagem) {
  const t = limpar(mensagem);
  return /^(cardapio completo|carpio completo|cadapio completo|ver cardapio completo|mostrar cardapio completo|cardapio todo|cardapio inteiro|todos os produtos|lista de produtos)$/.test(t);
}

function pediuCardapio(mensagem) {
  const t = limpar(mensagem);
  return /^(cardapios?|carpio|cardpio|cadapio|cardapoi|cardapo|menu|ver cardapio|ver o cardapio|quero ver o cardapio|me manda o cardapio|manda o cardapio|mostra o cardapio|tem cardapio|qual o cardapio)$/.test(t);
}

/* GEMINI + INTERPRETADOR DETERMINÍSTICO COM MEMÓRIA DE CORREÇÕES E ESTADO DO SITE AO VIVO */
async function chamarGemini(corpo, env) {
  const modelos = [GEMINI_MODEL, ...GEMINI_RESERVA.filter(m => m !== GEMINI_MODEL)];
  let ultimaResposta = null;
  let ultimoErro = null;
  for (const modelo of modelos) {
    try {
      const corpoModelo = JSON.parse(JSON.stringify(corpo));
      if (/^gemini-(2\.5|3\.)/.test(modelo)) {
        corpoModelo.generationConfig.thinkingConfig = { thinkingBudget: 0 };
      }
      let r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY
          },
          body: JSON.stringify(corpoModelo),
          signal: AbortSignal.timeout(TEMPO_LIMITE_GEMINI)
        }
      );
      if (r.status === 400 && corpoModelo.generationConfig?.thinkingConfig) {
        delete corpoModelo.generationConfig.thinkingConfig;
        r = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": env.GEMINI_API_KEY
            },
            body: JSON.stringify(corpoModelo),
            signal: AbortSignal.timeout(TEMPO_LIMITE_GEMINI)
          }
        );
      }
      if (r.ok) return r;
      ultimaResposta = r;
    } catch (erro) {
      ultimoErro = erro;
    }
  }
  if (ultimaResposta) return ultimaResposta;
  throw ultimoErro || new Error("Gemini indisponível");
}

function buscarCorrecaoRelevantePergunta(mensagem) {
  if (!CORRECOES_APRENDIDAS.length) return null;
  const t = normalizarBusca(mensagem);
  const ehPergunta =
    mensagem.includes("?") ||
    /\b(quanto|qual|quais|tem|como|horario|abre|fecha|entrega|frete|preco|valor|custa)\b/.test(t);
  if (!ehPergunta) return null;
  for (const c of CORRECOES_APRENDIDAS) {
    const alvo = normalizarBusca(c.produtoAlvo || "");
    if (alvo && alvo !== "taxa_entrega" && t.includes(alvo.replace(/^pizza\s+/, ""))) {
      if (c.novoPreco === null || c.novoPreco === undefined) return c;
    }
    const pergAnt = normalizarBusca(c.perguntaCliente || "");
    if (pergAnt && pergAnt.length >= 6 && (t === pergAnt || t.includes(pergAnt))) {
      if (c.novoPreco === null || c.novoPreco === undefined) return c;
    }
  }
  return null;
}

function interpretarSemIA(mensagem, estado, cardapio, taxaConsultada, siteVivo) {
  const t = normalizarBusca(mensagem);
  const produtos = produtosVisiveis(cardapio);

  const corrTexto = buscarCorrecaoRelevantePergunta(mensagem);
  if (corrTexto) {
    return { acao: "conversar", texto: corrTexto.correcaoDono };
  }

  if (/\bpix\b|\bchave\b|\bcnpj\b/.test(t) && !/pagar no pix|pagamento pix|^pix$/.test(t)) {
    const valorRef = estado.itens.length > 0 ? totalPedido(estado) : (estado.pedidoSite?.total ?? null);
    return { acao: "conversar", texto: mensagemDadosPix(valorRef) };
  }
  if (
    /\b(horarios?|expediente|quais dias|dias? de funcionamento)\b/.test(t) ||
    /\b(que horas|quando)\b.*\b(abr\w*|fech\w*|funcion\w*|atend\w*)/.test(t) ||
    /\b(abr\w*|aberto\w*|aberta|funcion\w*)\s+(hoje|agora|segunda|terca|quarta|quinta|sexta|sabado|domingo|ate)\b/.test(t) ||
    /\b(ta|esta|estao)\s+aberto/.test(t)
  ) {
    const horarioTexto = HORARIO_FUNCIONAMENTO || siteVivo?.horarioResumo || "";
    const statusAgora = siteVivo?.statusHorarioAgora ? ` (${siteVivo.statusHorarioAgora})` : "";
    return {
      acao: "conversar",
      texto: horarioTexto
        ? `🕒 *Horário de funcionamento no site:*\n${horarioTexto}${statusAgora}.\n\nPosso ajudar com seu pedido?`
        : "Nossa equipe confirma o horário de atendimento atualizado por aqui rapidinho! Enquanto isso, posso ajudar a montar seu pedido?"
    };
  }
  if (/onde fica|qual o endereco da loja|qual endereco de voces|endereco para retirar|onde busco|atende no local|comer ai|salao|presencial/.test(t)) {
    const endLoja = siteVivo?.enderecoLoja || "Prç. Manoel Joaquim Teodoro, Imbé de Minas - MG, 35323-000";
    return {
      acao: "conversar",
      texto: `📍 Ficamos na *${endLoja}*.\nTrabalhamos com *Delivery*, *Retirada no balcão* e também atendimento *presencial no local*!`
    };
  }
  if (/quanto.*(demora|tempo)|qual.*(prazo|previsao)|tempo medio|tempo de entrega|demora muito/.test(t)) {
    const tempoSite = siteVivo?.tempoMedioEntrega || "60 - 120 min";
    return {
      acao: "conversar",
      texto: `⏱️ O tempo médio configurado no nosso site para delivery é de *${tempoSite}*, podendo variar conforme o movimento da cozinha. Assim que confirmado, nossa equipe acompanha seu pedido!`
    };
  }
  if (/pedido minimo|valor minimo/.test(t)) {
    return {
      acao: "conversar",
      texto: siteVivo?.pedidoMinimo
        ? `Nosso valor mínimo para delivery é *${dinheiro(siteVivo.pedidoMinimo)}*.`
        : "Não exigimos valor mínimo de pedido! Você pode pedir qualquer item do cardápio. 😊"
    };
  }
  if (/agendar|pedido agendado|encomendar para mais tarde/.test(t)) {
    return {
      acao: "conversar",
      texto: siteVivo?.agendamentoAtivo
        ? "Sim, trabalhamos com pedidos agendados pelo site!"
        : "No momento os pedidos agendados estão desativados no site — atendemos os pedidos feitos na hora durante nosso expediente!"
    };
  }
  if (/cupom|cupons|codigo promocional|fidelidade|pontos/.test(t)) {
    const temCupom = (siteVivo?.cuponsAtivos || []).length > 0;
    return {
      acao: "conversar",
      texto: temCupom
        ? `Cupons ativos no site hoje: *${siteVivo.cuponsAtivos.join(", ")}*.`
        : "No momento não há cupons promocionais ou programa de fidelidade ativos no site. Posso mostrar nosso cardápio?"
    };
  }
  if (/aceita(m)? cartao|formas de pagamento|como posso pagar|quais pagamentos|aceita(m)? credito|aceita(m)? debito/.test(t)) {
    const meios = siteVivo?.meiosPagamentoAtivos?.length
      ? siteVivo.meiosPagamentoAtivos.join(", ")
      : "Pix, Dinheiro e Cartão";
    return {
      acao: "conversar",
      texto: `Formas de pagamento ativas: *${meios}* (no dinheiro levamos troco se precisar!).`
    };
  }
  if (/taxa de entrega|valor da entrega|quanto e a entrega|quanto custa a entrega|valor do frete/.test(t)) {
    const taxaReal = taxaConsultada ?? siteVivo?.taxaEntregaSite ?? null;
    return {
      acao: "conversar",
      texto: taxaReal !== null
        ? `Nossa taxa de entrega padrão na cidade é *${dinheiro(taxaReal)}* (para zona rural/roça, calculamos mediante localização).`
        : "A taxa de entrega é informada assim que você escolhe a opção *delivery* no fechamento do pedido."
    };
  }
  if (/maionese rose|molho rose/.test(t)) {
    return {
      acao: "conversar",
      texto: "A *Maionese Rose* está esgotada no site no momento, mas temos *Maionese sabor churrasco (R$ 3,00)*, *Maionese sabor alho (R$ 3,00)*, *Maionese comum* e *Catchup* disponíveis!"
    };
  }
  if (/adicional|adicionais|acrescimo|acrescentar/.test(t) && !/adicional gratis/.test(t)) {
    return {
      acao: "conversar",
      texto: "Aqui pelo atendimento virtual não trabalhamos com acréscimos/adicionais extras em pizzas e lanches (apenas a opção de borda e molho quando aplicável). Se precisar retirar algum ingrediente padrão (como sem cebola ou sem salada), é só me falar que anoto na observação para a cozinha!"
    };
  }

  const ehPergunta =
    mensagem.includes("?") ||
    /\b(quanto custa|qual o valor|qual o preco|quanto ta|quanto e|o que vem|quais ingredientes|vem com|tem o que)\b/.test(t);

  if (ehPergunta) {
    const encontradosPerg = [];
    for (const p of produtos) {
      const n = normalizarBusca(p.nome);
      const nSemPizza = n.replace(/^pizza\s+/, "");
      if (
        t.includes(n) ||
        (nSemPizza.length >= 5 && new RegExp(`\\b${nSemPizza.replace(/\s+/g, "\\s+")}\\b`).test(t))
      ) {
        if (!encontradosPerg.some(x => x.id === p.id)) {
          encontradosPerg.push(p);
        }
      }
    }
    if (!encontradosPerg.length) {
      const unico = localizarProduto(mensagem, produtos);
      if (unico) encontradosPerg.push(unico);
    }
    if (encontradosPerg.length) {
      const blocos = encontradosPerg.map(prodPerg => {
        const precos = prodPerg.opcoesPreco
          .map(o => o.preco !== null ? (o.nome ? `${o.nome}: ${dinheiro(o.preco)}` : dinheiro(o.preco)) : o.nome)
          .join(" | ");
        const ing = prodPerg.descricao ? `\nIngredientes: _${prodPerg.descricao}_` : "";
        return `• *${prodPerg.nome}*${ing}\n  Valor: *${precos}*`;
      });
      const infoAdic = /\b(adicional|adicionais|acrescimo)\b/.test(t)
        ? "\n\n_(Obs.: pelo atendimento virtual fazemos na receita tradicional do cardápio, sem adicionais extras no lanche/pizza.)_"
        : "";
      return {
        acao: "conversar",
        texto: `${blocos.join("\n\n")}${infoAdic}\n\nGostaria de adicionar ao seu pedido?`
      };
    }
  }

  const itensDetectados = extrairMultiplosItensDoTexto(mensagem, cardapio);
  if (itensDetectados.length > 0) {
    return {
      acao: "adicionar_produto",
      produto: itensDetectados[0].produto,
      sabor2: itensDetectados[0].sabor2 || "",
      variante: itensDetectados[0].variante || "",
      quantidade: itensDetectados[0].quantidade || 1,
      observacao: itensDetectados[0].observacao || "",
      itens: itensDetectados
    };
  }

  if (/^(delivery|entrega|quero entrega|para entregar)$/.test(t)) {
    return { acao: "informar_servico", servico: "DELIVERY" };
  }
  if (/^(retirada|retirar|vou buscar|buscar no balcao|retirar no balcao)$/.test(t)) {
    return { acao: "informar_servico", servico: "TAKEAWAY" };
  }

  return {
    acao: "conversar",
    texto: estado.pedidoSite?.recebido
      ? "Estou por aqui com seu pedido do site identificado! Se quiser tirar alguma dúvida ou *adicionar mais algum item* ao seu pedido, é só me dizer qual produto deseja."
      : "Claro! Você pode pedir para ver o *cardápio*, *pizzas*, *lanches*, *porções* ou *bebidas*, tirar dúvidas sobre valores e ingredientes, ou já me dizer o que gostaria de pedir hoje! 🍕🍔"
  };
}

async function consultarGemini(mensagem, estado, env, cardapio, taxaConsultada, siteVivo) {
  if (!env.GEMINI_API_KEY) {
    return interpretarSemIA(mensagem, estado, cardapio, taxaConsultada, siteVivo);
  }
  const produtos = produtosVisiveis(cardapio);
  const prod2Sab = localizarProdutoPizza2Sabores(cardapio);
  const infoPizza2Sabores = prod2Sab
    ? {
        nome: prod2Sab.name,
        tamanhos: obterOpcoesPrecoExibicao(prod2Sab),
        saboresAcrescimos: (prod2Sab.modifier_categories || [])
          .find(mc => /2 sabor/.test(limpar(mc.name)))
          ?.modifiers?.filter(m => modificadorDisponivel(m))
          ?.map(m => ({ nome: limparAsteriscos(m.name), acrescimo: preco(m.price) }))
      }
    : null;

  const blocoCorrecoes = CORRECOES_APRENDIDAS.length
    ? CORRECOES_APRENDIDAS.map(
        (c, i) =>
          `${i + 1}. ${c.perguntaCliente ? `Quando o cliente disser algo como "${String(c.perguntaCliente).slice(0, 160)}": ` : ""}${c.correcaoDono}${
            c.produtoAlvo
              ? ` [Produto: ${c.produtoAlvo}${c.varianteAlvo ? ` / ${c.varianteAlvo}` : ""}${
                  typeof c.novoPreco === "number" ? ` -> ${dinheiro(c.novoPreco)}` : ""
                }]`
              : ""
          }`
      ).join("\n")
    : "Nenhuma correção manual adicional.";

  const resumoSiteAtivo = {
    enderecoLoja: siteVivo?.enderecoLoja || "Prç. Manoel Joaquim Teodoro, Imbé de Minas - MG",
    horarioAtivoNoSite: HORARIO_FUNCIONAMENTO || siteVivo?.horarioResumo || "",
    statusAgora: siteVivo?.statusHorarioAgora || "",
    deliveryAtivo: siteVivo?.deliveryAtivo ?? true,
    taxaEntregaCidade: dinheiro(taxaConsultada ?? siteVivo?.taxaEntregaSite ?? 3),
    tempoMedioEntregaSite: siteVivo?.tempoMedioEntrega || "60 - 120min.",
    pedidoMinimo: siteVivo?.pedidoMinimo ? dinheiro(siteVivo.pedidoMinimo) : "Sem pedido mínimo",
    agendamentoAtivo: Boolean(siteVivo?.agendamentoAtivo),
    retiradaBalcaoAtiva: siteVivo?.retiradaAtiva ?? true,
    consumoNoLocalAtivo: siteVivo?.consumoLocalAtivo ?? true,
    pagamentosAtivos: siteVivo?.meiosPagamentoAtivos || ["Pix", "Dinheiro", "Cartão"],
    cuponsAtivos: siteVivo?.cuponsAtivos || [],
    programaFidelidadeAtivo: Boolean(siteVivo?.fidelidadeAtiva)
  };

  const historico = (estado.historicoIA || [])
    .slice(-10)
    .filter(h => ["user", "model"].includes(h.role))
    .map(h => ({ role: h.role, parts: [{ text: h.text }] }));

  historico.push({
    role: "user",
    parts: [{
      text: [
        "🚨 CORREÇÕES E REGRAS ENSINADAS PELO DONO (MEMÓRIA PERMANENTE — PRIORIDADE MÁXIMA ABSOLUTA):",
        blocoCorrecoes,
        "",
        "MENSAGEM ATUAL DO CLIENTE:",
        mensagem,
        "",
        "ESTADO ATUAL DA CONVERSA E DO PEDIDO:",
        JSON.stringify(contextoPedido(estado)),
        "",
        "PERGUNTA EM ABERTO (se houver etapa aguardando resposta):",
        perguntaPendente(estado) || "Nenhuma",
        "",
        "TUDO QUE ESTÁ ATIVADO E CONFIGURADO NO SITE AGORA (EM TEMPO REAL):",
        JSON.stringify(resumoSiteAtivo),
        "",
        "CARDÁPIO REAL OFICIAL DA KI-DELÍCIA (USE SOMENTE ESTES PREÇOS EXATOS!):",
        JSON.stringify(produtos),
        "",
        "TABELA OFICIAL PIZZA 2 SABORES (MEIA A MEIA):",
        JSON.stringify(infoPizza2Sabores),
        "",
        "BEBIDAS FIXAS E PREÇOS OFICIAIS:",
        montarListaBebidas(),
        "",
        "AVISO TEMPORÁRIO DE HOJE DEFINIDO PELA LOJA:",
        RUNTIME_CONFIG.avisoTemporario ? RUNTIME_CONFIG.avisoTemporario : "Nenhum aviso especial hoje.",
        "",
        "SITE:",
        SITE_URL,
        "",
        "DADOS DO PEDIDO FEITO NO SITE (se o cliente já pediu pelo site):",
        estado.pedidoSite?.recebido ? JSON.stringify(estado.pedidoSite) : "Nenhum",
        "",
        "DADOS PARA PAGAMENTO VIA PIX:",
        `Titular: ${PIX_TITULAR} | Chave Pix (CNPJ): ${PIX_CHAVE}`
      ].join("\n")
    }]
  });

  const instrucao = `
Você é o atendente virtual da KiDelícia, pizzaria e lanchonete, atendendo pelo WhatsApp em português brasileiro.
Tenha liberdade para conversar de forma natural, simpática e prestativa, respondendo qualquer pergunta do cliente com clareza, MAS seguindo rigorosamente todas as regras, configurações ativas do site e PREÇOS EXATOS abaixo:

REGRAS ABSOLUTAS DE MEMÓRIA, PREÇOS E PEDIDOS:
0. MEMÓRIA PERMANENTE DE CORREÇÕES DO DONO: Tudo o que estiver listado em "🚨 CORREÇÕES E REGRAS ENSINADAS PELO DONO" tem prioridade absoluta sobre qualquer outra informação! Nunca repita um erro que já foi corrigido ali.
1. CONHECIMENTO COMPLETO DO SITE: Use "TUDO QUE ESTÁ ATIVADO E CONFIGURADO NO SITE AGORA" para responder com exatidão sobre horários e dias abertos, endereço da loja, modalidades ativas (delivery, retirada, consumo no local), prazo médio de entrega, pedido mínimo, cupons e fidelidade.
2. PREÇOS 100% EXATOS DO SITE: NUNCA invente, arredonde ou chute preços! Use EXCLUSIVAMENTE os preços presentes em "CARDÁPIO REAL OFICIAL DA KI-DELÍCIA", "TABELA OFICIAL PIZZA 2 SABORES" e "BEBIDAS FIXAS E PREÇOS OFICIAIS".
   - Nas pizzas 2 sabores (meia a meia), o valor no site é: preço do tamanho (Média 6 fatias R$ 50,00 ou Grande 8 fatias R$ 60,00) + eventual acréscimo de cada metade em "saboresAcrescimos" (+ Borda se escolher borda recheada de R$ 10,00).
   - Bordas recheadas de pizza custam R$ 10,00 (ou Sem Borda R$ 0,00).
3. SEM ADICIONAIS EM PIZZA E LANCHE: Foram retirados os adicionais extras de pizza ("ACRECENTAR NA PIZZA") e de lanche ("ACRECENTAR NO LANCHE"). NUNCA ofereça nem pergunte ingredientes adicionais extras em pizzas ou lanches! (O sistema perguntará apenas Tamanho, Borda e Molhos quando obrigatórios no produto). Se o cliente pedir para RETIRAR um ingrediente padrão (ex.: "sem cebola", "sem salada"), aceite e preencha "observacao".
4. PEDIDOS DO SITE:
   - Se "DADOS DO PEDIDO FEITO NO SITE" existir, o cliente JÁ fez um pedido no site e o sistema já identificou!
   - Se o cliente quiser ADICIONAR qualquer produto ou bebida ao pedido que fez no site, use a ação "adicionar_produto" normalmente! O sistema incluirá junto ao pedido do site sem cobrar segunda entrega!
5. PIZZAS E MEIA A MEIA:
   - Diferencie pizzas doces (Nutella, Brigadeiro, Mesclado, Banana nevada, Chocolate com ovomaltine, Ninho) de salgadas.
   - Se o cliente pedir pizza meia a meia / 2 sabores informando os sabores, use acao "adicionar_produto" com "produto": "Pizza 2 Sabores", "sabor2": "<os dois sabores>" e "variante": "<tamanho se informado>".
6. NUNCA envie a saudação inicial novamente.
7. ZONA RURAL / ROÇA: Se disser que mora na roça/zona rural, responda apenas: "Poderia mandar a localização?"
8. RECLAMAÇÕES: Se relatar problema com pedido entregue/atrasado, peça desculpas com empatia e use acao "reclamacao".

9. REGRA CRÍTICA DE ANOTAÇÃO DE PRODUTOS (NUNCA ESQUEÇA ITENS!):
   - Sempre que o cliente pedir, escolher ou mencionar que quer comprar 1 ou mais produtos/bebidas, você DEVE OBRIGATORIAMENTE usar "acao": "adicionar_produto" e listar TODOS os itens pedidos no array "itens"!
   - NUNCA use "acao": "conversar" nem "informar_servico" dizendo "Anotei seu pedido" se "produtosNoCarrinho" estiver vazio! Só o comando "adicionar_produto" grava os itens no sistema.
   - Se o cliente mandar produtos E já mandar junto entrega/endereço/pagamento na mesma mensagem, use "acao": "adicionar_produto", coloque todos os produtos em "itens" e preencha também "servico", "endereco" ou "pagamento" no mesmo JSON!

Responda SOMENTE JSON válido neste formato exato:
{
  "acao": "conversar",
  "texto": "mensagem natural ao cliente",
  "produto": "",
  "sabor2": "",
  "variante": "",
  "quantidade": 1,
  "observacao": "",
  "itens": [],
  "servico": "",
  "nome": "",
  "endereco": "",
  "pagamento": "",
  "confirmacao": false
}

Formato de cada objeto dentro de "itens" quando houver 1 ou mais produtos pedidos:
{"produto": "nome exato do cardápio", "sabor2": "", "variante": "tamanho/opção se informado", "quantidade": 1, "observacao": ""}

AÇÕES PERMITIDAS:
- "conversar"
- "adicionar_produto"
- "remover_produto"
- "observacao_pedido"
- "informar_servico" (DELIVERY ou TAKEAWAY)
- "informar_nome"
- "informar_endereco"
- "informar_pagamento" (Pix, Dinheiro ou Cartão)
- "confirmar" (somente confirmacao: true na etapa de confirmação)
- "cancelar"
- "site"
- "reclamacao"
`;

  const response = await chamarGemini({
    systemInstruction: { parts: [{ text: instrucao }] },
    contents: historico,
    generationConfig: {
      maxOutputTokens: 2048,
      responseMimeType: "application/json"
    }
  }, env);

  const raw = await response.text();
  let dados;
  try {
    dados = JSON.parse(raw);
  } catch {
    throw new Error("Resposta inválida do Gemini: " + raw.slice(0, 250));
  }
  if (!response.ok) {
    throw new Error(dados?.error?.message || `Gemini HTTP ${response.status}`);
  }
  const partesResposta = (dados?.candidates?.[0]?.content?.parts || []).filter(p => !p?.thought);
  const texto = partesResposta
    .map(p => p.text || "")
    .join("")
    .trim();
  if (!texto) throw new Error("Gemini não retornou resposta.");

  let resultado = null;
  try {
    resultado = JSON.parse(texto);
  } catch {
    const limpo = texto.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    const trecho = limpo.match(/\{[\s\S]*\}/);
    try {
      resultado = trecho ? JSON.parse(trecho[0]) : JSON.parse(limpo);
    } catch {
      resultado = limpo && !limpo.startsWith("{") ? { acao: "conversar", texto: limpo } : null;
    }
  }
  if (!resultado) throw new Error("Gemini retornou JSON inválido.");

  estado.historicoIA ||= [];
  estado.historicoIA.push({ role: "user", text: mensagem });
  estado.historicoIA.push({ role: "model", text: texto });
  estado.historicoIA = estado.historicoIA.slice(-12);
  return resultado;
}

/* HISTÓRICO PERSISTENTE (60 DIAS) NO KV + PONTE DE TELEMETRIA E ADMIN API */
const TTL_LOG_60_DIAS = 60 * 86400;

function chaveDataHojeSP(dateObj = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(dateObj);
  const y = parts.find(p => p.type === "year")?.value || "2026";
  const m = parts.find(p => p.type === "month")?.value || "01";
  const d = parts.find(p => p.type === "day")?.value || "01";
  return `${y}-${m}-${d}`;
}

function descreverEstadoRoboWorker(estado) {
  if (!estado) return "Aguardando nova mensagem";
  if (estado.pausadoEquipeAte && Number(estado.pausadoEquipeAte) > Date.now()) {
    const mins = Math.max(1, Math.ceil((Number(estado.pausadoEquipeAte) - Date.now()) / 60000));
    return `Equipe atendendo (retoma auto em ${mins} min)`;
  }
  if (estado.atendimentoHumano) {
    return `Aguardando Atendente Humano (${estado.motivoHumano || "suporte"})`;
  }
  const ag = estado.aguardando;
  if (ag?.tipo === "configurar_produto") {
    return `Configurando Produto: ${ag.produto_nome || ""} (${ag.etapa === "variante" ? "escolhendo tamanho" : "escolhendo opção"})`;
  }
  if (ag?.tipo === "mais_produtos") {
    return estado.modoAdicaoSite
      ? "Perguntando se quer incluir mais itens no pedido do site"
      : "Perguntando se deseja mais algum produto";
  }
  if (ag?.tipo === "escolher_servico") return "Escolhendo Delivery ou Retirada no Balcão";
  if (ag?.tipo === "perguntar_troco" || ag?.tipo === "informar_valor_troco") {
    return "Calculando Troco (Pagamento em Dinheiro)";
  }
  if (ag?.tipo === "localizacao_roca") return "Aguardando Localização GPS (Entrega Rural)";
  if (ag?.tipo === "detalhe_reclamacao") return "Coletando Detalhes de Reclamação";
  if (ag?.tipo === "ver_pizzas_doces") return "Consultando Pizzas (perguntou se quer ver doces)";
  switch (estado.etapa) {
    case "servico": return "Escolhendo Modalidade (Delivery / Retirada)";
    case "nome": return "Coletando Nome do Cliente";
    case "endereco": return "Coletando Endereço de Entrega";
    case "telefone": return "Coletando Telefone com DDD";
    case "pagamento": return "Escolhendo Forma de Pagamento";
    case "confirmar":
      return estado.modoAdicaoSite
        ? "Aguardando Confirmação da Inclusão no Pedido do Site"
        : "Aguardando Confirmação Final do Pedido";
    case "pedido_finalizado":
      return `Pedido Confirmado (#${estado.numeroPedido || "enviado"})`;
    default:
      if (estado.pedidoSite?.recebido) {
        return `Pedido do Site Identificado (#${estado.pedidoSite.codigo || "ativo"}) — Pronto p/ dúvidas ou adições`;
      }
      if ((estado.itens || []).length > 0) {
        return `Montando Pedido (${estado.itens.length} item(ns) no carrinho)`;
      }
      return "Atendimento Livre / Pronto";
  }
}

function extrairRemetenteParaPainel(body, identificador, estado) {
  const candidatosNome = [
    body?.sender_name,
    body?.senderName,
    body?.pushName,
    body?.push_name,
    body?.notifyName,
    body?.contact_name,
    body?.contactName,
    body?.sender?.name,
    body?.sender?.pushName,
    body?.contact?.name,
    body?.data?.pushName,
    typeof body?.name === "string" ? body.name : "",
    // WhatsAuto manda o nome do contato salvo no campo "sender"
    typeof body?.sender === "string" && !/^[+\d\s().-]+(@.*)?$/.test(body.sender) ? body.sender : "",
    estado?.nome,
    estado?.pedidoSite?.nome
  ];
  let remetenteNome = "";
  for (const c of candidatosNome) {
    if (typeof c === "string" && c.trim() && !/^(sem-identificador|whatsauto|bot)$/i.test(c.trim())) {
      remetenteNome = c.trim();
      break;
    }
  }
  const telBruto = estado?.telefonePedido || estado?.pedidoSite?.telefone || body?.phone || identificador || "";
  return {
    remetenteNome: remetenteNome || String(identificador || ""),
    remetenteTelefone: String(telBruto || "")
  };
}

async function gravarHistoricoNoKV(kv, dados) {
  if (!kv?.get || !kv?.put) return;
  try {
    const agoraIso = new Date().toISOString();
    const dayKey = chaveDataHojeSP();
    const estado = dados.estado || {};
    const estadoDesc = descreverEstadoRoboWorker(estado);
    const totalCalc = Array.isArray(estado.itens) && estado.itens.length > 0
      ? totalPedido(estado)
      : Number(estado.pedidoSite?.total || 0);

    // 1. Grava interação no bucket do dia (TTL 60 dias)
    const logKey = `kidelicia:log:v7:${dayKey}`;
    const rawLog = await kv.get(logKey);
    const arrLog = rawLog ? JSON.parse(rawLog) : [];
    arrLog.push({
      workerMsgId: dados.workerMsgId || `${dayKey}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      tipo: dados.tipo || "robo",
      atendente: dados.atendente || "",
      silencioso: Boolean(dados.silencioso || (!dados.reply && dados.tipo !== "equipe")),
      identificador: dados.identificador,
      remetenteNome: dados.remetenteNome,
      remetenteTelefone: dados.remetenteTelefone,
      perguntaCliente: String(dados.mensagemCliente || "").slice(0, 1800),
      respostaRobo: String(dados.tipo === "equipe" ? dados.mensagemCliente || "" : dados.reply || "").slice(0, 3000),
      etapaRobo: estadoDesc,
      acaoRobo: String(dados.acaoExecutada || estado.aguardando?.tipo || estado.etapa || "atendimento"),
      tempoRespostaMs: Number(dados.tempoRespostaMs || 0),
      estadoSnapshot: {
        etapa: estado.etapa || "conversa",
        estadoDescricao: estadoDesc,
        aguardando: estado.aguardando?.tipo || null,
        modoAdicaoSite: Boolean(estado.modoAdicaoSite),
        servico: estado.servico || null,
        pagamento: estado.pagamento || "",
        itensNoCarrinho: (estado.itens || []).map(i => ({
          nome: i.nome,
          variante: i.variant_name || "",
          quantidade: i.quantidade,
          subtotal: Math.round((i.precoUnitario || 0) * i.quantidade * 100) / 100
        })),
        totalCarrinho: totalCalc
      },
      createdAt: agoraIso
    });
    await kv.put(logKey, JSON.stringify(arrLog.slice(-250)), { expirationTtl: TTL_LOG_60_DIAS });

    // 2. Atualiza índice de datas disponíveis (últimos 65 dias)
    const rawDates = await kv.get("kidelicia:logdates:v7");
    const arrDates = rawDates ? JSON.parse(rawDates) : [];
    if (!arrDates.includes(dayKey)) {
      arrDates.unshift(dayKey);
      await kv.put("kidelicia:logdates:v7", JSON.stringify(arrDates.slice(0, 65)), {
        expirationTtl: TTL_LOG_60_DIAS
      });
    }

    // 3. Atualiza índice de sessões ativas em execução
    const rawSess = await kv.get("kidelicia:sessions:v7");
    const arrSess = rawSess ? JSON.parse(rawSess) : [];
    const filtradas = arrSess.filter(s => s.identificador !== dados.identificador);
    filtradas.unshift({
      identificador: dados.identificador,
      remetenteNome: dados.remetenteNome,
      clienteNome: String(estado.nome || estado.pedidoSite?.nome || ""),
      telefonePedido: String(estado.telefonePedido || estado.pedidoSite?.telefone || ""),
      remetenteTelefone: String(dados.remetenteTelefone || ""),
      etapa: String(estado.etapa || "conversa"),
      acaoRecente: String(estado.aguardando?.tipo || estado.etapa || "atendimento"),
      aguardandoTipo: String(estado.aguardando?.tipo || ""),
      estadoDescricao: estadoDesc,
      origemSite: Boolean(estado.pedidoSite?.recebido),
      atendimentoHumano: Boolean(estado.atendimentoHumano),
      totalAtual: totalCalc.toFixed(2),
      ultimaMensagemCliente: String(dados.mensagemCliente || "").slice(0, 500),
      ultimaRespostaRobo: String(dados.reply || "").slice(0, 500),
      estadoJson: estado,
      updatedAt: agoraIso
    });
    await kv.put("kidelicia:sessions:v7", JSON.stringify(filtradas.slice(0, 60)), {
      expirationTtl: TTL_LOG_60_DIAS
    });

    // 4. Se identificou ou adicionou item em pedido do site, salva no log de pedidos do site
    if (dados.eventoSite && estado.pedidoSite) {
      const ps = estado.pedidoSite;
      const rawSite = await kv.get("kidelicia:siteorders:v7");
      const arrSite = rawSite ? JSON.parse(rawSite) : [];
      const codigo = ps.codigo || ps.dailyNumber || ps.publicId || "";
      const existenteIdx = arrSite.findIndex(
        o => (codigo && o.codigoPedido === codigo) || o.identificador === dados.identificador
      );
      const subAdic = (ps.itensAdicionados || []).reduce((a, c) => a + Number(c.subtotal || 0), 0);
      const registro = {
        identificador: dados.identificador,
        codigoPedido: codigo,
        olaOrderId: ps.olaOrderId || "",
        clienteNome: ps.nome || dados.remetenteNome || "",
        telefone: ps.telefone || dados.remetenteTelefone || "",
        endereco: ps.endereco || "",
        servico: ps.servico || "DELIVERY",
        pagamento: ps.pagamento || "",
        totalOriginal: Number(ps.totalOriginal || ps.total || 0),
        totalAdicional: subAdic,
        totalFinal: Number(ps.total || 0),
        resumoOriginal: ps.resumo || "",
        itensOriginais: (ps.itensTexto || []).map(l => ({ nome: l, variante: "", quantidade: 1, subtotal: 0 })),
        itensAdicionados: ps.itensAdicionados || [],
        statusSincronizacao: dados.eventoSite === "adicao_confirmada" ? "itens_adicionados" : "identificado",
        dataPedido: ps.em || agoraIso
      };
      if (existenteIdx >= 0 && dados.eventoSite === "adicao_confirmada") {
        arrSite[existenteIdx] = { ...arrSite[existenteIdx], ...registro };
      } else {
        arrSite.unshift(registro);
      }
      await kv.put("kidelicia:siteorders:v7", JSON.stringify(arrSite.slice(0, 200)), {
        expirationTtl: TTL_LOG_60_DIAS
      });
    }
  } catch (e) {
    console.warn("AVISO LOG KV:", String(e?.message || e));
  }
}

function ehMensagemDaEquipeWorker(body) {
  if (!body || typeof body !== "object") return false;
  const flags = [
    body.fromMe,
    body.from_me,
    body.isFromMe,
    body.is_from_me,
    body.self,
    body.outgoing,
    body.key?.fromMe,
    body.message?.key?.fromMe,
    body.data?.fromMe,
    body.data?.from_me,
    body.data?.isFromMe,
    body.data?.key?.fromMe,
    body.data?.message?.key?.fromMe
  ];
  for (const f of flags) {
    if (f === true || f === "true" || f === 1) return true;
  }
  const dir = String(body.direction || body.data?.direction || body.type_message || "").toLowerCase();
  if (["outgoing", "outbound", "sent", "agent", "staff", "equipe"].includes(dir)) return true;
  const st = String(body.sender_type || body.author_type || "").toLowerCase();
  return ["agent", "staff", "human", "owner", "equipe"].includes(st);
}

function ehEcoDoProprioRoboWorker(mensagem) {
  const s = String(mensagem || "").trim();
  return s.startsWith("🟠 *KI DELÍCIA*") && s.includes("Sabor que conquista!");
}

async function sincronizarCorrecoesDoPainel(env, kv) {
  if (Date.now() < CACHE_CORRECOES_SYNC.expira) return;
  CACHE_CORRECOES_SYNC.expira = Date.now() + 18000;
  try {
    if (kv?.get) {
      const [rawKv, rawCfg] = await Promise.all([
        kv.get("kidelicia:corrections:v7"),
        kv.get("kidelicia:config:v8")
      ]);
      if (rawKv) {
        const parsed = JSON.parse(rawKv);
        if (Array.isArray(parsed)) {
          CORRECOES_APRENDIDAS = parsed;
          CACHE_CARDAPIO.expira = 0;
        }
      }
      if (rawCfg) {
        const parsedCfg = JSON.parse(rawCfg);
        if (parsedCfg && typeof parsedCfg === "object") {
          RUNTIME_CONFIG = { ...RUNTIME_CONFIG, ...parsedCfg };
        }
      }
    }
  } catch {}
  const baseUrl = String(env?.PAINEL_URL || PAINEL_URL || "").replace(/\/+$/, "");
  if (!baseUrl) return;
  try {
    const r = await fetch(`${baseUrl}/api/corrections-feed`, {
      signal: AbortSignal.timeout(2000)
    });
    if (r.ok) {
      const d = await r.json();
      if (Array.isArray(d?.correcoes)) {
        CORRECOES_APRENDIDAS = d.correcoes;
        CACHE_CARDAPIO.expira = 0;
        if (kv?.put) {
          await kv.put("kidelicia:corrections:v7", JSON.stringify(d.correcoes), {
            expirationTtl: TTL_LOG_60_DIAS
          });
        }
      }
      if (d?.runtimeConfig && typeof d.runtimeConfig === "object") {
        RUNTIME_CONFIG = { ...RUNTIME_CONFIG, ...d.runtimeConfig };
        if (kv?.put) {
          await kv.put("kidelicia:config:v8", JSON.stringify(RUNTIME_CONFIG), {
            expirationTtl: TTL_LOG_60_DIAS
          });
        }
      }
    }
  } catch {}
}

/* ============================================================================
 * 🔔 ALERTAS NO CELULAR DO DONO (RECLAMAÇÃO / ENTREGA NA ROÇA)
 * ========================================================================== */
/* ============================================================================
 * ALERTAS NO CELULAR DO DONO
 * ----------------------------------------------------------------------------
 * Quando um cliente faz uma RECLAMAÇÃO ou pede ENTREGA NA ROÇA / ZONA RURAL,
 * o robô dispara uma notificação que APITA no celular do dono.
 *
 * Canal principal: app gratuito "ntfy" (Android / iPhone), sem cadastro.
 *   1. Instale o app ntfy no celular.
 *   2. Toque em "+" e assine o mesmo tópico configurado no painel.
 * Canal opcional: Telegram (bot token + chat id).
 *
 * A mesma lógica existe em public/worker-kidelicia.js (Cloudflare Worker).
 * ========================================================================== */
// ALERTAS-INICIO (gerado de src/lib/alertas-celular.ts por scripts/sync-alertas-worker.mjs)
/* ============================================================================
 * ALERTAS NO CELULAR DO DONO
 * ----------------------------------------------------------------------------
 * Quando um cliente faz uma RECLAMAÇÃO ou pede ENTREGA NA ROÇA / ZONA RURAL,
 * o robô dispara uma notificação que APITA no celular do dono.
 *
 * Canal principal: app gratuito "ntfy" (Android / iPhone), sem cadastro.
 *   1. Instale o app ntfy no celular.
 *   2. Toque em "+" e assine o mesmo tópico configurado no painel.
 * Canal opcional: Telegram (bot token + chat id).
 *
 * A mesma lógica existe em public/worker-kidelicia.js (Cloudflare Worker).
 * ========================================================================== */
function linkWhatsApp(telefone) {
    let d = String(telefone || "").replace(/\D/g, "");
    if (!d || d.length < 10)
        return "";
    if (d.length <= 11)
        d = "55" + d;
    return `https://wa.me/${d}`;
}
function formatarTelefone(telefone) {
    const d = String(telefone || "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
    if (d.length === 11)
        return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    if (d.length === 10)
        return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return d.length >= 8 ? d : "";
}
function cortar(texto, max = 300) {
    const t = String(texto || "").replace(/\s+/g, " ").trim();
    return t.length > max ? t.slice(0, max - 1) + "…" : t;
}
function linhaCliente(ctx) {
    const tel = formatarTelefone(ctx.telefone);
    const nome = ctx.nome?.trim() || "Cliente";
    return tel ? `👤 ${nome} • 📞 ${tel}` : `👤 ${nome}`;
}
function resumoCarrinho(estado) {
    const itens = estado?.itens || [];
    if (!itens.length)
        return "";
    return ("\n🛒 " +
        itens
            .slice(0, 6)
            .map((i) => `${i.quantidade || 1}x ${i.nome || "item"}`)
            .join(", "));
}
/**
 * Compara o estado da conversa ANTES e DEPOIS da mensagem e devolve
 * os alertas que precisam apitar no celular.
 */
function detectarAlertasConversa(antes, depois, ctx) {
    const alertas = [];
    const zap = linkWhatsApp(ctx.telefone);
    const acoesZap = zap ? [{ rotulo: "Abrir WhatsApp", url: zap }] : [];
    const nome = ctx.nome?.trim() || "Cliente";
    const tipoAntes = antes?.aguardando?.tipo || "";
    const tipoDepois = depois?.aguardando?.tipo || "";
    // 1) Reclamação começou
    if (tipoDepois === "detalhe_reclamacao" && tipoAntes !== "detalhe_reclamacao") {
        alertas.push({
            tipo: "reclamacao",
            titulo: `🚨 RECLAMAÇÃO — ${nome}`,
            mensagem: `${linhaCliente(ctx)}\n💬 "${cortar(ctx.mensagem)}"\n\nO robô pediu os detalhes. Entre na conversa!`,
            prioridade: 5,
            tags: ["rotating_light", "angry"],
            linkClique: zap || undefined,
            acoes: acoesZap,
        });
    }
    // 2) Cliente detalhou a reclamação (robô passou para atendimento humano)
    const qtdAntes = antes?.reclamacoes?.length || 0;
    const qtdDepois = depois?.reclamacoes?.length || 0;
    if (qtdDepois > qtdAntes) {
        const ultima = depois?.reclamacoes?.[qtdDepois - 1];
        alertas.push({
            tipo: "reclamacao_detalhe",
            titulo: `🚨 RECLAMAÇÃO (detalhes) — ${nome}`,
            mensagem: `${linhaCliente(ctx)}\n📝 "${cortar(ultima?.texto || ctx.mensagem, 500)}"\n\nRobô pausado para esse cliente: aguardando você responder.`,
            prioridade: 5,
            tags: ["rotating_light", "warning"],
            linkClique: zap || undefined,
            acoes: acoesZap,
        });
    }
    // 3) Cliente disse que é da roça / zona rural (robô pediu a localização)
    if (tipoDepois === "localizacao_roca" && tipoAntes !== "localizacao_roca") {
        alertas.push({
            tipo: "roca",
            titulo: `🚜 ENTREGA NA ROÇA — ${nome}`,
            mensagem: `${linhaCliente(ctx)}\n💬 "${cortar(ctx.mensagem)}"${resumoCarrinho(depois)}\n\nO robô pediu a localização. Prepare a taxa de entrega.`,
            prioridade: 4,
            tags: ["tractor", "round_pushpin"],
            linkClique: zap || undefined,
            acoes: acoesZap,
        });
    }
    // 4) Localização recebida (entrega rural: taxa precisa ser calculada pela equipe)
    const locAntes = antes?.localizacaoCliente;
    const locDepois = depois?.localizacaoCliente;
    const locNova = locDepois &&
        Number.isFinite(Number(locDepois.latitude)) &&
        (!locAntes ||
            Number(locAntes.latitude) !== Number(locDepois.latitude) ||
            Number(locAntes.longitude) !== Number(locDepois.longitude));
    if (locNova && locDepois) {
        const mapa = `https://maps.google.com/?q=${locDepois.latitude},${locDepois.longitude}`;
        alertas.push({
            tipo: "roca_localizacao",
            titulo: `📍 LOCALIZAÇÃO (roça) — ${nome}`,
            mensagem: `${linhaCliente(ctx)}\n🗺️ ${mapa}${resumoCarrinho(depois)}\n\nVeja a distância e informe a taxa de entrega ao cliente.`,
            prioridade: 5,
            tags: ["round_pushpin", "tractor"],
            linkClique: mapa,
            acoes: [{ rotulo: "Ver no mapa", url: mapa }, ...acoesZap],
        });
    }
    return alertas;
}
function alertaPermitido(alerta, cfg) {
    if (alerta.tipo === "teste")
        return true;
    if (alerta.tipo.startsWith("reclamacao"))
        return cfg.alertaReclamacao !== false;
    if (alerta.tipo.startsWith("roca"))
        return cfg.alertaRoca !== false;
    return true;
}
function alertasConfigurados(cfg) {
    return Boolean(cfg && (String(cfg.ntfyTopico || "").trim() || (cfg.telegramBotToken && cfg.telegramChatId)));
}
async function enviarNtfy(alerta, cfg) {
    const topico = String(cfg.ntfyTopico || "").trim();
    if (!topico)
        return false;
    const servidor = String(cfg.ntfyServidor || "https://ntfy.sh").trim().replace(/\/+$/, "");
    const r = await fetch(servidor, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            topic: topico,
            title: alerta.titulo,
            message: alerta.mensagem,
            priority: alerta.prioridade,
            tags: alerta.tags,
            ...(alerta.linkClique ? { click: alerta.linkClique } : {}),
            ...(alerta.acoes?.length
                ? {
                    actions: alerta.acoes.slice(0, 3).map((a) => ({
                        action: "view",
                        label: a.rotulo,
                        url: a.url,
                        clear: true,
                    })),
                }
                : {}),
        }),
        signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) {
        const txt = await r.text().catch(() => "");
        throw new Error(`ntfy respondeu HTTP ${r.status} ${txt.slice(0, 160)}`.trim());
    }
    return true;
}
async function enviarTelegram(alerta, cfg) {
    const token = String(cfg.telegramBotToken || "").trim();
    const chatId = String(cfg.telegramChatId || "").trim();
    if (!token || !chatId)
        return false;
    const links = (alerta.acoes || []).map((a) => `${a.rotulo}: ${a.url}`).join("\n");
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            chat_id: chatId,
            text: `${alerta.titulo}\n\n${alerta.mensagem}${links ? `\n\n${links}` : ""}`,
            disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) {
        const txt = await r.text().catch(() => "");
        throw new Error(`Telegram respondeu HTTP ${r.status} ${txt.slice(0, 160)}`.trim());
    }
    return true;
}
/** Envia os alertas permitidos. Nunca lança erro (não pode travar o atendimento). */
async function enviarAlertasCelular(alertas, cfg) {
    const erros = [];
    const resultados = [];
    let enviados = 0;
    if (!alertasConfigurados(cfg)) {
        const erro = "Alertas não configurados (falta o tópico do ntfy)";
        for (const a of alertas) {
            resultados.push({ titulo: a.titulo, tipo: a.tipo, ok: false, erro, em: new Date().toISOString() });
        }
        return { enviados, erros: [erro], resultados };
    }
    for (const alerta of alertas) {
        if (!alertaPermitido(alerta, cfg))
            continue;
        const tentativas = await Promise.allSettled([
            String(cfg.ntfyTopico || "").trim() ? enviarNtfy(alerta, cfg) : Promise.resolve(false),
            cfg.telegramBotToken && cfg.telegramChatId ? enviarTelegram(alerta, cfg) : Promise.resolve(false),
        ]);
        const ok = tentativas.some((r) => r.status === "fulfilled" && r.value === true);
        const erro = tentativas
            .map((r) => (r.status === "rejected" ? String(r.reason?.message || r.reason) : ""))
            .filter(Boolean)
            .join("; ");
        if (ok)
            enviados++;
        else
            erros.push(erro || "Falha ao enviar");
        resultados.push({
            titulo: alerta.titulo,
            tipo: alerta.tipo,
            ok,
            erro: ok ? "" : erro || "Falha ao enviar",
            em: new Date().toISOString(),
        });
    }
    return { enviados, erros, resultados };
}
function alertaDeTeste() {
    return {
        tipo: "teste",
        titulo: "🔔 Teste de alerta — Ki Delícia",
        mensagem: "Tudo certo! Você vai receber um aviso assim quando um cliente fizer uma RECLAMAÇÃO ou pedir ENTREGA NA ROÇA.",
        prioridade: 5,
        tags: ["bell", "white_check_mark"],
    };
}
/** Gera um tópico difícil de adivinhar (quem souber o tópico recebe os alertas). */
function gerarTopicoNtfy() {
    const aleatorio = Array.from({ length: 10 }, () => "abcdefghijkmnpqrstuvwxyz23456789".charAt(Math.floor(Math.random() * 32))).join("");
    return `kidelicia-${aleatorio}`;
}
// ALERTAS-FIM

/* Guarda os últimos alertas (enviado ou erro) para mostrar no painel */
async function registrarAlertasKV(kv, resultados, cliente = {}) {
  if (!kv?.get || !kv?.put || !resultados?.length) return;
  try {
    const raw = await kv.get("kidelicia:alertas:v1");
    const arr = raw ? JSON.parse(raw) : [];
    for (const r of resultados) {
      arr.unshift({ ...r, cliente: cliente.nome || "", identificador: cliente.identificador || "" });
    }
    await kv.put("kidelicia:alertas:v1", JSON.stringify(arr.slice(0, 80)), { expirationTtl: TTL_LOG_60_DIAS });
  } catch {}
}

function configAlertasWorker(env) {
  return {
    // O tópico salvo pelo painel vale mais que a variável (assim dá para trocar pelo painel)
    // (só vale o tópico salvo pelo painel novo, marcado com ntfyTopicoEm; tópicos antigos são ignorados)
    ntfyTopico: String((RUNTIME_CONFIG.ntfyTopicoEm && RUNTIME_CONFIG.ntfyTopico) || env?.NTFY_TOPIC || RUNTIME_CONFIG.ntfyTopico || "").trim(),
    ntfyServidor: String(env?.NTFY_SERVER || RUNTIME_CONFIG.ntfyServidor || "https://ntfy.sh").trim(),
    telegramBotToken: String(env?.TELEGRAM_BOT_TOKEN || RUNTIME_CONFIG.telegramBotToken || "").trim(),
    telegramChatId: String(env?.TELEGRAM_CHAT_ID || RUNTIME_CONFIG.telegramChatId || "").trim(),
    alertaReclamacao: RUNTIME_CONFIG.alertaReclamacao !== false,
    alertaRoca: RUNTIME_CONFIG.alertaRoca !== false
  };
}

async function reportarExecucaoAoPainel(env, dadosTelemetria) {
  const baseUrl = String(env?.PAINEL_URL || PAINEL_URL || "").replace(/\/+$/, "");
  if (!baseUrl) return;
  try {
    let olaOrders = undefined;
    if (env?.OLA_CLICK_TOKEN && Date.now() > CACHE_ORDERS_SYNC.expira) {
      CACHE_ORDERS_SYNC.expira = Date.now() + 45000;
      try {
        const lista = await ola("GET", "/orders?sort=-created_at&per_page=50", env);
        const arr = Array.isArray(lista) ? lista : (Array.isArray(lista?.data) ? lista.data : []);
        if (arr.length) olaOrders = arr;
      } catch {}
    }
    await fetch(`${baseUrl}/api/worker-telemetry`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...dadosTelemetria,
        ...(olaOrders ? { olaOrders } : {})
      }),
      signal: AbortSignal.timeout(3500)
    });
  } catch {}
}

async function atenderRotasAdmin(caminho, metodo, request, env) {
  const kv = localizarKV(env);

  if (caminho === "/admin/status" && metodo === "GET") {
    const rawSess = await kv.get("kidelicia:sessions:v7");
    const sess = rawSess ? JSON.parse(rawSess) : [];
    const rawCorr = await kv.get("kidelicia:corrections:v7");
    const corr = rawCorr ? JSON.parse(rawCorr) : CORRECOES_APRENDIDAS;
    return out({
      ok: true,
      servidor: "KiDelícia Worker",
      status: "em_execucao",
      modelo: GEMINI_MODEL,
      temOlaClickToken: Boolean(env?.OLA_CLICK_TOKEN),
      temGeminiApiKey: Boolean(env?.GEMINI_API_KEY),
      sessoesAtivas: sess.length,
      totalCorrecoes: Array.isArray(corr) ? corr.length : 0,
      agora: new Date().toISOString()
    });
  }

  if (caminho === "/admin/history" && metodo === "GET") {
    const rawDates = await kv.get("kidelicia:logdates:v7");
    const dates = rawDates ? JSON.parse(rawDates) : [];
    const interacoes = [];
    for (const dKey of dates.slice(0, 35)) {
      const raw = await kv.get(`kidelicia:log:v7:${dKey}`);
      if (raw) {
        try {
          const items = JSON.parse(raw);
          if (Array.isArray(items)) interacoes.push(...items);
        } catch {}
      }
    }
    interacoes.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const rawSess = await kv.get("kidelicia:sessions:v7");
    const sessions = rawSess ? JSON.parse(rawSess) : [];
    const rawSite = await kv.get("kidelicia:siteorders:v7");
    const siteOrders = rawSite ? JSON.parse(rawSite) : [];
    const rawCorr = await kv.get("kidelicia:corrections:v7");
    const corrections = rawCorr ? JSON.parse(rawCorr) : CORRECOES_APRENDIDAS;
    return out({
      ok: true,
      dates,
      interacoes,
      sessions,
      siteOrders,
      corrections
    });
  }

  if (caminho === "/admin/orders" && metodo === "GET") {
    if (!env?.OLA_CLICK_TOKEN) {
      return out({ ok: false, orders: [], erro: "OLA_CLICK_TOKEN não configurado neste Worker." });
    }
    const todos = [];
    try {
      const hoje = chaveDataHojeSP();
      const [y, m] = hoje.split("-").map(Number);
      const prevY = m === 1 ? y - 1 : y;
      const prevM = m === 1 ? 12 : m - 1;
      const startDate = `${prevY}-${String(prevM).padStart(2, "0")}-01`;
      let usarFiltro = true;

      for (let page = 1; page <= 6; page++) {
        const qs = usarFiltro
          ? `/orders?sort=-created_at&per_page=50&page=${page}&filter[start_date]=${startDate}&filter[end_date]=${hoje}`
          : `/orders?sort=-created_at&per_page=50&page=${page}`;
        const resp = await fetch(API + qs, {
          headers: { "X-API-Key": env.OLA_CLICK_TOKEN, Accept: "application/json" },
          signal: AbortSignal.timeout(7500)
        });
        if (resp.status === 422 && usarFiltro && page === 1) {
          usarFiltro = false;
          page = 0;
          continue;
        }
        if (!resp.ok) {
          const txt = await resp.text();
          return out({
            ok: false,
            orders: todos,
            erro: `OlaClick /v1/orders HTTP ${resp.status}: ${txt.slice(0, 220)}`
          });
        }
        const j = await resp.json();
        const lista = Array.isArray(j?.data) ? j.data : (Array.isArray(j) ? j : []);
        todos.push(...lista);
        if (!j?.pagination?.has_more || lista.length < 50) break;
      }
      return out({ ok: true, orders: todos, total: todos.length });
    } catch (e) {
      return out({ ok: false, orders: todos, erro: String(e?.message || e) });
    }
  }

  if (caminho === "/admin/corrections" && metodo === "POST") {
    const body = await lerCorpo(request);
    if (Array.isArray(body?.correcoes)) {
      CORRECOES_APRENDIDAS = body.correcoes;
      CACHE_CARDAPIO.expira = 0;
      await kv.put("kidelicia:corrections:v7", JSON.stringify(body.correcoes), {
        expirationTtl: TTL_LOG_60_DIAS
      });
      return out({ ok: true, total: body.correcoes.length });
    }
    return out({ ok: false, erro: "Envie { correcoes: [...] }" }, 400);
  }

  if (caminho === "/admin/config" && metodo === "POST") {
    const body = await lerCorpo(request);
    const novo = {
      roboAtivo: typeof body?.roboAtivo === "boolean" ? body.roboAtivo : RUNTIME_CONFIG.roboAtivo,
      pausaAutoEquipe: typeof body?.pausaAutoEquipe === "boolean" ? body.pausaAutoEquipe : RUNTIME_CONFIG.pausaAutoEquipe,
      minutosPausaEquipe: body?.minutosPausaEquipe !== undefined
        ? Math.max(1, Math.min(240, Number(body.minutosPausaEquipe) || 20))
        : RUNTIME_CONFIG.minutosPausaEquipe,
      avisoTemporario: typeof body?.avisoTemporario === "string"
        ? body.avisoTemporario.trim().slice(0, 400)
        : RUNTIME_CONFIG.avisoTemporario,
      ntfyTopico: typeof body?.ntfyTopico === "string" ? body.ntfyTopico.trim() : RUNTIME_CONFIG.ntfyTopico,
      ntfyServidor: typeof body?.ntfyServidor === "string" && body.ntfyServidor.trim()
        ? body.ntfyServidor.trim()
        : RUNTIME_CONFIG.ntfyServidor,
      telegramBotToken: typeof body?.telegramBotToken === "string" ? body.telegramBotToken.trim() : RUNTIME_CONFIG.telegramBotToken,
      telegramChatId: typeof body?.telegramChatId === "string" ? body.telegramChatId.trim() : RUNTIME_CONFIG.telegramChatId,
      alertaReclamacao: typeof body?.alertaReclamacao === "boolean" ? body.alertaReclamacao : RUNTIME_CONFIG.alertaReclamacao,
      alertaRoca: typeof body?.alertaRoca === "boolean" ? body.alertaRoca : RUNTIME_CONFIG.alertaRoca
    };
    RUNTIME_CONFIG = novo;
    await kv.put("kidelicia:config:v8", JSON.stringify(novo), {
      expirationTtl: TTL_LOG_60_DIAS
    });
    return out({ ok: true, config: novo });
  }

  if (caminho === "/admin/pause" && metodo === "POST") {
    const body = await lerCorpo(request);
    const id = String(body?.identificador || "").trim();
    const mins = Math.max(1, Math.min(240, Number(body?.minutos || RUNTIME_CONFIG.minutosPausaEquipe || 30)));
    if (id) {
      const ate = Date.now() + mins * 60000;
      const chave = "chat:v7:" + id;
      const est = (await lerEstado(kv, chave)) || novoEstado(id);
      est.atendimentoHumano = true;
      est.motivoHumano = "equipe";
      est.pausadoEquipeAte = ate;
      await salvarEstado(kv, chave, est);
      const rawSess = await kv.get("kidelicia:sessions:v7");
      if (rawSess) {
        const arr = JSON.parse(rawSess).map(s =>
          s.identificador === id
            ? { ...s, atendimentoHumano: true, estadoJson: est, updatedAt: new Date().toISOString() }
            : s
        );
        await kv.put("kidelicia:sessions:v7", JSON.stringify(arr), {
          expirationTtl: TTL_LOG_60_DIAS
        });
      }
    }
    return out({ ok: true });
  }

  if (caminho === "/admin/release" && metodo === "POST") {
    const body = await lerCorpo(request);
    const id = String(body?.identificador || "").trim();
    if (id) {
      const chave = "chat:v7:" + id;
      const est = await lerEstado(kv, chave);
      if (est) {
        est.atendimentoHumano = false;
        est.pausadoEquipeAte = null;
        await salvarEstado(kv, chave, est);
      }
      const rawSess = await kv.get("kidelicia:sessions:v7");
      if (rawSess) {
        const arr = JSON.parse(rawSess).map(s =>
          s.identificador === id
            ? {
                ...s,
                atendimentoHumano: false,
                estadoJson: est || s.estadoJson,
                updatedAt: new Date().toISOString()
              }
            : s
        );
        await kv.put("kidelicia:sessions:v7", JSON.stringify(arr), {
          expirationTtl: TTL_LOG_60_DIAS
        });
      }
    }
    return out({ ok: true });
  }

  return null;
}

// PAINEL-INICIO
/* ============================================================================
 * 📊 PAINEL DO DONO DENTRO DO WORKER  →  https://SEU-WORKER/painel
 * Dados REAIS do KV: clientes, reclamações, roça, conversas, pedidos do site.
 * Opções: ligar/pausar robô, pausar/devolver cliente, aviso do dia, alertas.
 * Senha: variável PAINEL_SENHA no Worker (Settings → Variables and Secrets).
 * ========================================================================== */
const PAINEL_COOKIE = "kd_painel";

function esc(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function zapParaHtml(texto) {
  let t = String(texto || "")
    .replace(/^🟠 \*KI DELÍCIA\*\n━+\n?/, "")
    .replace(/\n?━+\n🧡 \*Sabor que conquista!\*\s*$/, "")
    .trim();
  return esc(t)
    .replace(/\*([^*\n]+)\*/g, "<b>$1</b>")
    .replace(/(^|\s)_([^_\n]+)_/g, "$1<i>$2</i>")
    .replace(/\n/g, "<br>");
}

async function tokenPainel(senha) {
  const dados = new TextEncoder().encode(`kidelicia-painel::${senha}`);
  const hash = await crypto.subtle.digest("SHA-256", dados);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function lerCookie(request, nome) {
  const c = request.headers.get("Cookie") || "";
  const m = c.match(new RegExp("(?:^|;\\s*)" + nome + "=([^;]+)"));
  return m ? decodeURIComponent(m[1]) : "";
}

const ICONES = {
  agora: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  conversas: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z"/>',
  pedidos: '<path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
  alertas: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4l2-2z"/><path d="M10 21h4"/>',
  robo: '<rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01"/>',
  ensinar: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>'
};
const icone = (n) =>
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[n] || ""}</svg>`;

const CSS_PAINEL = `
:root{--bg:#f6f1ea;--bg2:#efe6da;--card:#ffffff;--card2:#faf6f1;--line:rgba(60,35,15,.10);--ink:#22160f;--mut:#7b6a5d;--or:#e8590c;--or2:#ff922b;--rose:#e03159;--amb:#d48806;--grn:#12a36b;--sky:#1c7ed6;--vio:#7048e8;--sh:0 1px 2px rgba(60,35,15,.06),0 8px 24px -12px rgba(60,35,15,.18);--inp:#fff;--topbg:rgba(246,241,234,.88);--navbg:rgba(255,255,255,.96)}
[data-tema=escuro]{--bg:#0f0b09;--bg2:#17110e;--card:#1a1411;--card2:#221a16;--line:rgba(255,236,220,.09);--ink:#f7f1ec;--mut:#a99d94;--or:#ff7a1a;--or2:#ffb020;--rose:#ff5c7a;--amb:#ffc23d;--grn:#3ddc97;--sky:#5cc8ff;--vio:#b49bff;--sh:0 1px 0 rgba(255,255,255,.03) inset,0 10px 30px -14px rgba(0,0,0,.6);--inp:#120d0b;--topbg:rgba(15,11,9,.88);--navbg:rgba(24,18,15,.97)}
*{box-sizing:border-box;min-width:0}
html{scroll-padding-top:80px}
body{margin:0;background:radial-gradient(1200px 500px at 85% -10%,rgba(255,146,43,.16),transparent 60%),var(--bg);background-attachment:fixed;color:var(--ink);font:15px/1.5 "Plus Jakarta Sans",system-ui,sans-serif;padding-bottom:88px;transition:background-color .2s}
@media(min-width:900px){body{padding-bottom:0}}
a{color:var(--or)}
.top{position:sticky;top:0;z-index:20;background:var(--topbg);backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
.top .in{max-width:1200px;margin:0 auto;padding:10px 16px;display:flex;align-items:center;gap:10px;justify-content:space-between}
.marca{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--ink)}
.marca .ic{width:40px;height:40px;border-radius:13px;background:linear-gradient(140deg,#ffb347,#ff6a00 60%,#e8590c);display:grid;place-items:center;font-weight:900;color:#fff;font-size:19px;box-shadow:0 6px 16px -6px rgba(232,89,12,.7)}
.marca b{font-size:17px;letter-spacing:-.01em}.marca b span{color:var(--or)}
.status{font-size:12px;color:var(--mut)}
.dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px;vertical-align:1px}
.dot.viva{animation:pulso 1.8s infinite}
@keyframes pulso{0%{box-shadow:0 0 0 0 currentColor}70%{box-shadow:0 0 0 7px transparent}100%{box-shadow:0 0 0 0 transparent}}
.tabs{display:none;gap:2px;background:var(--card2);border:1px solid var(--line);padding:4px;border-radius:14px}
@media(min-width:900px){.tabs{display:flex}}
.tabs a,.nav a{display:flex;align-items:center;gap:7px;text-decoration:none;color:var(--mut);font-weight:700;font-size:14px;padding:8px 13px;border-radius:10px;position:relative}
.tabs a:hover{color:var(--ink)}
.tabs a.on{color:#fff;background:linear-gradient(135deg,var(--or2),var(--or));box-shadow:0 4px 12px -4px rgba(232,89,12,.6)}
.nav{position:fixed;left:0;right:0;bottom:0;z-index:30;display:grid;grid-template-columns:repeat(6,1fr);background:var(--navbg);backdrop-filter:blur(14px);border-top:1px solid var(--line);padding:6px 4px calc(6px + env(safe-area-inset-bottom))}
@media(min-width:900px){.nav{display:none}}
.nav a{flex-direction:column;gap:2px;font-size:10.5px;padding:6px 1px;justify-content:center;min-height:50px}
.nav a.on{color:var(--or)}
.nav a.on svg{transform:translateY(-1px)}
.badge{position:absolute;top:2px;right:calc(50% - 22px);background:var(--rose);color:#fff;font-size:10px;font-weight:800;border-radius:999px;padding:0 5px;line-height:16px;font-style:normal}
.tabs .badge{position:static;margin-left:2px}
.topac{display:flex;gap:6px;align-items:center}
.ico{width:40px;height:40px;padding:0;border-radius:12px}
main{max-width:1200px;margin:0 auto;padding:16px}
section.aba{display:none}section.aba.on{display:block;animation:entra .25s ease}
@keyframes entra{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
h1{font-size:28px;line-height:1.1;margin:6px 0 14px;letter-spacing:-.025em;font-weight:800}
h2{font-size:16px;margin:0 0 12px;font-weight:800}
.card{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:16px;box-shadow:var(--sh)}
.g{display:grid;gap:12px}
.k4{grid-template-columns:repeat(2,minmax(0,1fr))}
@media(min-width:900px){.k4{grid-template-columns:repeat(4,minmax(0,1fr))}.c2{grid-template-columns:minmax(0,5fr) minmax(0,7fr)}.c2b{grid-template-columns:repeat(2,minmax(0,1fr))}}
.kpi{position:relative;overflow:hidden}
.kpi small{display:block;color:var(--mut);font-weight:700;font-size:13px}
.kpi strong{display:block;font-size:30px;font-weight:800;line-height:1.15;margin:4px 0 2px;letter-spacing:-.02em}
.kpi span{font-size:13px;color:var(--mut)}
.kpi i{position:absolute;right:12px;top:12px;font-style:normal;font-size:22px;opacity:.9}
.urg{background:linear-gradient(135deg,rgba(224,49,89,.10),rgba(255,146,43,.08)),var(--card);border-color:rgba(224,49,89,.35)}
.chip{display:inline-flex;align-items:center;gap:4px;padding:2px 10px;border-radius:999px;font-size:12px;font-weight:700;border:1px solid}
.rose{color:var(--rose);border-color:color-mix(in srgb,var(--rose) 40%,transparent);background:color-mix(in srgb,var(--rose) 10%,transparent)}
.amb{color:var(--amb);border-color:color-mix(in srgb,var(--amb) 45%,transparent);background:color-mix(in srgb,var(--amb) 12%,transparent)}
.grn{color:var(--grn);border-color:color-mix(in srgb,var(--grn) 40%,transparent);background:color-mix(in srgb,var(--grn) 10%,transparent)}
.sky{color:var(--sky);border-color:color-mix(in srgb,var(--sky) 40%,transparent);background:color-mix(in srgb,var(--sky) 10%,transparent)}
.vio{color:var(--vio);border-color:color-mix(in srgb,var(--vio) 40%,transparent);background:color-mix(in srgb,var(--vio) 10%,transparent)}
.lst{display:grid;gap:8px}
.cli{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;padding:12px;border-radius:16px;background:var(--card2);border:1px solid var(--line);border-left:4px solid var(--line)}
.cli[data-tag=reclamacao]{border-left-color:var(--rose)}.cli[data-tag=roca]{border-left-color:var(--amb)}.cli[data-tag=equipe]{border-left-color:var(--vio)}.cli[data-tag=pedido]{border-left-color:var(--grn)}
.cli b{font-size:15px}.cli .ul{color:var(--mut);font-size:13px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.acoes{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:40px;padding:0 14px;border-radius:12px;border:1px solid var(--line);font:800 13px "Plus Jakarta Sans",sans-serif;cursor:pointer;text-decoration:none;color:var(--ink);background:var(--card);transition:transform .08s,filter .15s}
.btn:hover{filter:brightness(.97)}.btn:active{transform:scale(.97)}
[data-tema=escuro] .btn:hover{filter:brightness(1.2)}
.bp{background:linear-gradient(135deg,var(--or2),var(--or));color:#fff;border:0;box-shadow:0 6px 16px -8px rgba(232,89,12,.8)}
.bz{background:color-mix(in srgb,var(--grn) 13%,var(--card));color:var(--grn);border-color:color-mix(in srgb,var(--grn) 40%,transparent)}
.br{background:color-mix(in srgb,var(--rose) 12%,var(--card));color:var(--rose);border-color:color-mix(in srgb,var(--rose) 40%,transparent)}
.big{min-height:48px;font-size:15px;padding:0 20px}
form{margin:0}
input,select,textarea{font:16px "Plus Jakarta Sans",sans-serif;color:var(--ink);background:var(--inp);border:1px solid var(--line);border-radius:12px;padding:10px 12px;min-height:44px;width:100%}
textarea{min-height:80px;resize:vertical}
:focus-visible{outline:2px solid var(--or);outline-offset:2px}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.sp{justify-content:space-between}
.mut{color:var(--mut);font-size:13px}
.vazio{text-align:center;color:var(--mut);padding:26px 8px}
.msg{border-radius:16px;padding:12px;background:var(--card2);border:1px solid var(--line)}
.msg .cab{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;font-size:13px}
.msg .cab a{color:var(--ink);text-decoration:none}
.bal{display:grid;gap:8px}
@media(min-width:700px){.bal{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
.b1,.b2,.b3{border-radius:14px;padding:9px 11px;font-size:14px}
.b1{background:color-mix(in srgb,var(--grn) 8%,var(--card));border:1px solid color-mix(in srgb,var(--grn) 25%,transparent)}
.b2{background:color-mix(in srgb,var(--or) 7%,var(--card));border:1px solid color-mix(in srgb,var(--or) 25%,transparent)}
.b3{background:color-mix(in srgb,var(--vio) 8%,var(--card));border:1px solid color-mix(in srgb,var(--vio) 28%,transparent)}
.b1 small,.b2 small,.b3 small{display:block;font-weight:800;font-size:11px;margin-bottom:3px;letter-spacing:.04em}
.b1 small{color:var(--grn)}.b2 small{color:var(--or)}.b3 small{color:var(--vio)}
.filtros{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;margin-bottom:10px}
.filtros button{flex:none;min-height:38px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--mut);font:700 13px "Plus Jakarta Sans",sans-serif;cursor:pointer}
.filtros button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.aviso{border-radius:14px;padding:12px 14px;margin-bottom:12px;font-weight:700}
.av-ok{background:color-mix(in srgb,var(--grn) 12%,var(--card));border:1px solid color-mix(in srgb,var(--grn) 40%,transparent);color:var(--grn)}
.av-er{background:color-mix(in srgb,var(--rose) 11%,var(--card));border:1px solid color-mix(in srgb,var(--rose) 40%,transparent);color:var(--rose)}
.chk{display:grid;gap:8px}
.chk div{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:12px;background:var(--card2);border:1px solid var(--line)}
.chk i{font-style:normal;flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:900}
.ok-i{background:var(--grn);color:#fff}.er-i{background:var(--rose);color:#fff}.wa-i{background:var(--amb);color:#fff}
.sw{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px;border-radius:14px;background:var(--card2);border:1px solid var(--line)}
.pill{min-width:96px}
.sw>span{flex:1}.sw form{flex:none}
table{width:100%;border-collapse:collapse;font-size:14px}
td{padding:8px 6px;border-top:1px solid var(--line);vertical-align:top}
.topico{font:700 15px ui-monospace,Menlo,monospace;background:var(--card2);border:1px dashed var(--or);border-radius:12px;padding:10px 12px;word-break:break-all}
details.rr{position:relative}
details.rr summary{list-style:none}details.rr summary::-webkit-details-marker{display:none}
details.rr .menu{position:absolute;z-index:15;left:0;top:calc(100% + 6px);width:min(320px,80vw);background:var(--card);border:1px solid var(--line);border-radius:14px;box-shadow:var(--sh);padding:6px;display:grid;gap:2px}
details.rr .menu a{display:block;padding:9px 10px;border-radius:10px;text-decoration:none;color:var(--ink);font-size:14px}
details.rr .menu a:hover{background:var(--card2)}
.hero{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:6px}
.hero p{margin:0;color:var(--mut)}
.somon{color:#fff!important;background:linear-gradient(135deg,var(--or2),var(--or))!important;border:0!important}
details.corr{margin-top:8px}
details.corr>summary{list-style:none;display:inline-flex;min-height:34px;font-size:12px}details.corr>summary::-webkit-details-marker{display:none}
details.corr form{margin-top:8px;display:grid;gap:8px;padding:10px;border-radius:14px;background:var(--card);border:1px dashed var(--or)}
.regra{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;padding:12px;border-radius:14px;background:var(--card2);border:1px solid var(--line)}
.regra q{display:block;color:var(--mut);font-size:13px;margin-bottom:4px}
.exs{display:flex;gap:6px;flex-wrap:wrap}.exs button{min-height:34px;font-size:12px}
.toast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:10px 16px;border-radius:12px;font-weight:700;z-index:50;box-shadow:var(--sh)}
@media(min-width:900px){.toast{bottom:24px}}
footer{color:var(--mut);font-size:12px;text-align:center;padding:18px 0 8px}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
`;

function htmlPainel(corpo, titulo = "Painel KiDelícia", extraHead = "") {
  return new Response(
    `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#e8590c">
<script>try{var t=localStorage.getItem("kd_tema")||(matchMedia("(prefers-color-scheme: dark)").matches?"escuro":"claro");document.documentElement.dataset.tema=t}catch(e){}</script>
<title>${esc(titulo)}</title>${extraHead}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>${CSS_PAINEL}</style></head><body>${corpo}</body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } }
  );
}

function telaLoginPainel(erro = "", semSenha = false) {
  const corpo = semSenha
    ? `<main><div class="card" style="max-width:520px;margin:12vh auto">
        <div class="marca"><div class="ic">K</div><b>Ki<span>Delícia</span></b></div>
        <h2 style="margin-top:16px">Falta só criar a senha do painel</h2>
        <p class="mut">Na Cloudflare, abra este Worker → <b>Settings</b> → <b>Variables and Secrets</b> → <b>Add</b>:</p>
        <p>Nome: <b>PAINEL_SENHA</b><br>Valor: a senha que você quiser.</p>
        <p class="mut">Clique em <b>Deploy</b> e recarregue esta página.</p></div></main>`
    : `<main><form method="POST" action="/painel/entrar" class="card" style="max-width:400px;margin:14vh auto;display:grid;gap:14px">
        <div class="marca"><div class="ic">K</div><div><b>Ki<span>Delícia</span></b><div class="mut">Painel do dono</div></div></div>
        <label for="senha" style="font-weight:700">Senha do painel</label>
        <input id="senha" name="senha" type="password" required autofocus autocomplete="current-password">
        ${erro ? `<div style="color:#ff9fb2;font-weight:700;font-size:13px">${esc(erro)}</div>` : ""}
        <button class="btn bp big" type="submit">Entrar</button>
        <div class="mut" style="text-align:center">Fica conectado por 60 dias neste aparelho.</div></form></main>`;
  return htmlPainel(corpo, "Entrar — KiDelícia");
}

function classificarSessao(s) {
  const est = s.estadoJson || {};
  if (Number(est.pausadoEquipeAte || 0) > Date.now() || (s.atendimentoHumano && est.motivoHumano === "equipe")) {
    const mins = Math.max(1, Math.ceil((Number(est.pausadoEquipeAte || 0) - Date.now()) / 60000));
    return { rot: `Com você (robô pausado ${Number(est.pausadoEquipeAte) > Date.now() ? mins + " min" : ""})`, cor: "vio", tag: "equipe", urg: false, pausado: true };
  }
  if (s.aguardandoTipo === "detalhe_reclamacao" || (s.atendimentoHumano && est.motivoHumano === "reclamacao"))
    return { rot: "🚨 Reclamação", cor: "rose", tag: "reclamacao", urg: true, pausado: Boolean(s.atendimentoHumano) };
  if (s.aguardandoTipo === "localizacao_roca") return { rot: "🚜 Roça • esperando localização", cor: "amb", tag: "roca", urg: true };
  if (est.taxaPendente) return { rot: "🚜 Roça • definir a taxa", cor: "amb", tag: "roca", urg: true };
  if (s.atendimentoHumano) return { rot: "Esperando a equipe", cor: "amb", tag: "equipe", urg: true, pausado: true };
  if (s.etapa === "pedido_finalizado") return { rot: "Pedido enviado ✓", cor: "grn", tag: "pedido", urg: false };
  if (s.origemSite) return { rot: "Pedido do site", cor: "sky", tag: "pedido", urg: false };
  return { rot: s.estadoDescricao || "Em conversa", cor: "grn", tag: "conversa", urg: false };
}

function horaSP(iso) {
  try {
    return new Date(iso).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}
function dataBR(dayKey) {
  const [y, m, d] = String(dayKey).split("-");
  return d && m ? `${d}/${m}/${y}` : dayKey;
}
function linkZap(tel) {
  let d = String(tel || "").replace(/\D/g, "");
  if (d.length < 10 || d.length > 13) return "";
  if (d.length <= 11) d = "55" + d;
  return `https://wa.me/${d}`;
}
function tagsDaMensagem(i) {
  const t = [];
  const etapa = String(i.etapaRobo || "") + " " + String(i.acaoRobo || "");
  if (/reclama/i.test(etapa)) t.push("reclamacao");
  if (/roca|rural|localiza/i.test(etapa) || /^\[Localização/.test(i.perguntaCliente || "")) t.push("roca");
  if (i.tipo === "equipe") t.push("equipe");
  if (/pedido|site|confirm/i.test(etapa)) t.push("pedido");
  return t.join(" ");
}

async function lerKVJson(kv, k, padrao) {
  try {
    const r = await kv.get(k);
    return r ? JSON.parse(r) : padrao;
  } catch {
    return padrao;
  }
}

async function salvarRuntimeConfig(kv, patch) {
  // Lê a versão mais nova salva (outra instância pode ter mudado algo) antes de gravar
  const atual = await lerKVJson(kv, "kidelicia:config:v8", null);
  RUNTIME_CONFIG = { ...RUNTIME_CONFIG, ...(atual && typeof atual === "object" ? atual : {}), ...patch };
  await kv.put("kidelicia:config:v8", JSON.stringify(RUNTIME_CONFIG), { expirationTtl: TTL_LOG_60_DIAS });
}

function formAcao(acao, campos, rotulo, classe = "btn", volta = "") {
  const inputs = Object.entries(campos || {})
    .map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`)
    .join("");
  return `<form method="POST" action="/painel/acao"><input type="hidden" name="acao" value="${esc(acao)}"><input type="hidden" name="volta" value="${esc(volta)}">${inputs}<button class="${classe}" type="submit">${rotulo}</button></form>`;
}

/* ---------- Correções (ensinar o robô) ---------- */
function detectarAlvoEPrecoWorker(correcaoDono, perguntaCliente = "") {
  const textoCorrNorm = normalizarBusca(correcaoDono);
  const textoCombinado = normalizarBusca(`${correcaoDono} ${perguntaCliente}`);
  if (/\b(taxa de entrega|valor da entrega|frete|taxa)\b/.test(textoCorrNorm)) {
    const val = /\d/.test(correcaoDono) ? extrairValorDinheiro(correcaoDono) : null;
    if (val !== null) return { produtoAlvo: "taxa_entrega", varianteAlvo: "", novoPreco: val };
  }
  const nomes = [];
  for (const cat of CACHE_CARDAPIO.dados || CATALOGO_OFICIAL_KIDELICIA || []) for (const p of cat.products || []) if (p?.name) nomes.push(String(p.name));
  nomes.sort((a, b) => b.length - a.length);
  let produtoAlvo = "";
  for (const fonte of [textoCorrNorm, textoCombinado]) {
    if (produtoAlvo) break;
    for (const nome of nomes) {
      const pNorm = normalizarBusca(nome);
      const pSem = pNorm.replace(/^pizza\s+/, "");
      if (fonte.includes(pNorm) || (pSem.length >= 5 && new RegExp(`\\b${pSem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")}\\b`).test(fonte))) {
        produtoAlvo = nome;
        break;
      }
    }
  }
  let varianteAlvo = "";
  if (/\b(grande|8 fatias)\b/.test(textoCombinado)) varianteAlvo = "Grande";
  else if (/\b(media|medio|6 fatias)\b/.test(textoCombinado)) varianteAlvo = "Média";
  else if (/\b(pequena|broto|brotinho|4 fatias)\b/.test(textoCombinado)) varianteAlvo = "Pequena";
  const semUnidades = String(correcaoDono || "").replace(/\b\d+\s*(?:litros?|lts?|ml|fatias|gramas|g\b|sabores|min|minutos|horas?|h\b)/gi, " ");
  const temPreco = /r\$|\breais\b|\bcusta\b|\bvalor\b|\bpreco\b|\bpreço\b|,\d{2}/i.test(semUnidades);
  const novoPreco = produtoAlvo && temPreco ? extrairValorDinheiro(semUnidades) : null;
  return { produtoAlvo, varianteAlvo: produtoAlvo ? varianteAlvo : "", novoPreco };
}

function explicarCorrecao(c) {
  if (c.produtoAlvo === "taxa_entrega" && typeof c.novoPreco === "number") return `Taxa de entrega agora é ${dinheiro(c.novoPreco)}`;
  if (c.produtoAlvo && typeof c.novoPreco === "number") return `Preço de ${c.produtoAlvo}${c.varianteAlvo ? " (" + c.varianteAlvo + ")" : ""} agora é ${dinheiro(c.novoPreco)}`;
  if (c.produtoAlvo && /\b(acabou|esgotou|esgotad[oa]|indisponivel|nao temos mais|nao tem mais)\b/.test(normalizarBusca(c.correcaoDono))) return `${c.produtoAlvo}${c.varianteAlvo ? " (" + c.varianteAlvo + ")" : ""} sai do cardápio do robô`;
  if (c.produtoAlvo) return `Regra sobre ${c.produtoAlvo}`;
  if (c.perguntaCliente) return "Resposta certa para essa pergunta";
  return "Regra geral";
}

async function salvarCorrecoes(kv, lista) {
  CORRECOES_APRENDIDAS = lista.slice(0, 200);
  CACHE_CARDAPIO.expira = 0;
  CACHE_CORRECOES_SYNC.expira = 0;
  await kv.put("kidelicia:corrections:v7", JSON.stringify(CORRECOES_APRENDIDAS), { expirationTtl: TTL_LOG_60_DIAS * 6 });
}

async function lerCorrecoes(kv) {
  const l = await lerKVJson(kv, "kidelicia:corrections:v7", null);
  return Array.isArray(l) ? l : CORRECOES_APRENDIDAS;
}

function formCorrigir(i, volta) {
  return `<details class="corr"><summary class="btn">✏️ Corrigir o robô</summary>
    <form method="POST" action="/painel/acao">
      <input type="hidden" name="acao" value="corrigir_msg"><input type="hidden" name="volta" value="${esc(volta)}">
      <input type="hidden" name="msgId" value="${esc(i.workerMsgId || "")}">
      <input type="hidden" name="pergunta" value="${esc(String(i.perguntaCliente || "").slice(0, 500))}">
      <input type="hidden" name="resposta" value="${esc(String(i.respostaRobo || "").slice(0, 1000))}">
      <label class="mut">Qual seria a resposta certa? Escreva como você falaria para o cliente.</label>
      <textarea name="correcao" maxlength="800" required placeholder="Ex.: A pizza grande de calabresa custa R$ 45,00 • Hoje acabou o frango • Entregamos até 23h"></textarea>
      <button class="btn bp" type="submit">Salvar e ensinar o robô</button>
    </form></details>`;
}

const RESPOSTAS_PADRAO = [
  "Oi {nome}! Aqui é da Ki Delícia. Já estou vendo seu pedido, um minutinho 🙏",
  "{nome}, peço desculpas pela demora! Seu pedido já está saindo 🛵",
  "{nome}, seu pedido saiu para entrega agora! 🍕",
  "{nome}, sinto muito pelo problema. Vou resolver agora pra você.",
  "{nome}, para entrega na roça, me manda sua localização pelo WhatsApp (📎 → Localização), por favor?",
  "{nome}, a taxa de entrega para sua região fica R$ ___. Posso confirmar?"
];
function respostasProntas() {
  const r = Array.isArray(RUNTIME_CONFIG.respostasProntas) ? RUNTIME_CONFIG.respostasProntas.filter(Boolean) : [];
  return r.length ? r : RESPOSTAS_PADRAO;
}
function menuRespostas(zap, nome) {
  if (!zap) return "";
  const primeiro = String(nome || "").trim().split(/\s+/)[0] || "";
  const nomeOk = /^[\p{L}]{2,}$/u.test(primeiro) ? primeiro.charAt(0).toUpperCase() + primeiro.slice(1).toLowerCase() : "";
  const itens = respostasProntas()
    .map((t) => {
      const txt = t.replace(/\{nome\}/g, nomeOk).replace(/^,\s*/, "").replace(/\s+,/g, ",").replace(/^\s*!/, "").trim();
      return `<a href="${esc(zap)}?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">${esc(txt)}</a>`;
    })
    .join("");
  return `<details class="rr"><summary class="btn">⚡ Resposta rápida</summary><div class="menu">${itens}</div></details>`;
}

function cartaoCliente(s, volta) {
  const c = classificarSessao(s);
  const nome = s.clienteNome || s.remetenteNome || s.identificador;
  const zap = linkZap(s.telefonePedido || s.remetenteTelefone || s.identificador);
  const total = Number(s.totalAtual || 0);
  return `<div class="cli" data-tag="${esc(c.tag)}">
    <div><b>${esc(nome)}</b><div class="ul">${esc(s.ultimaMensagemCliente || "")}</div>
      <div class="row" style="margin-top:6px"><span class="chip ${c.cor}">${esc(c.rot)}</span>${total > 0 ? `<span class="chip sky">${esc(dinheiro(total))}</span>` : ""}</div>
      <div class="acoes">
        <a class="btn" href="/painel?cliente=${encodeURIComponent(s.identificador)}">Ver conversa</a>
        ${zap ? `<a class="btn bz" href="${esc(zap)}" target="_blank" rel="noopener">WhatsApp</a>` : ""}
        ${menuRespostas(zap, s.clienteNome || s.remetenteNome)}
        ${c.pausado
          ? formAcao("devolver_cliente", { id: s.identificador }, "Devolver ao robô", "btn", volta)
          : formAcao("pausar_cliente", { id: s.identificador, minutos: 60 }, "Eu assumo (pausar robô)", "btn", volta)}
      </div></div>
    <div class="mut" style="text-align:right">${esc(horaSP(s.updatedAt))}</div></div>`;
}

function blocoMensagem(i, volta = "/painel#conversas", corrigidas = null) {
  const nome = i.remetenteNome || i.identificador;
  const link = `/painel?cliente=${encodeURIComponent(i.identificador)}`;
  if (i.tipo === "equipe") {
    return `<div class="msg" data-tag="${esc(tagsDaMensagem(i))}" data-nome="${esc(String(nome).toLowerCase())}">
      <div class="cab"><a href="${link}"><b>${esc(nome)}</b></a><span class="mut">${esc(horaSP(i.createdAt))}</span></div>
      <div class="b3"><small>EQUIPE RESPONDEU${i.atendente ? " • " + esc(i.atendente) : ""}</small>${zapParaHtml(i.respostaRobo)}</div></div>`;
  }
  return `<div class="msg" data-tag="${esc(tagsDaMensagem(i))}" data-nome="${esc(String(nome).toLowerCase())}">
    <div class="cab"><span><a href="${link}"><b>${esc(nome)}</b></a> <span class="mut">• ${esc(i.etapaRobo || "")}</span></span><span class="mut">${esc(horaSP(i.createdAt))}</span></div>
    <div class="bal"><div class="b1"><small>CLIENTE</small>${zapParaHtml(i.perguntaCliente)}</div>
    <div class="b2"><small>${i.silencioso ? "ROBÔ EM SILÊNCIO" : "ROBÔ"}${corrigidas && corrigidas.has(i.workerMsgId) ? ' <span class="chip grn" style="margin-left:4px">✓ corrigido</span>' : ""}</small>${i.silencioso ? '<span class="mut">(você ou a equipe estava atendendo, ou o robô estava pausado)</span>' : zapParaHtml(i.respostaRobo)}
    ${!i.silencioso && i.respostaRobo && !(corrigidas && corrigidas.has(i.workerMsgId)) ? formCorrigir(i, volta) : ""}</div></div></div>`;
}

async function montarPainelDono(request, env, kv) {
  const url = new URL(request.url);
  const hoje = chaveDataHojeSP();
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("dia") || "") ? url.searchParams.get("dia") : hoje;
  const ehHoje = dia === hoje;
  const aviso = url.searchParams.get("ok") || "";
  const avisoErro = url.searchParams.get("erro") || "";

  const [datas, log, sessoesTodas, pedidosSite, ultimosAlertas, correcoes] = await Promise.all([
    lerKVJson(kv, "kidelicia:logdates:v7", []),
    lerKVJson(kv, `kidelicia:log:v7:${dia}`, []),
    lerKVJson(kv, "kidelicia:sessions:v7", []),
    lerKVJson(kv, "kidelicia:siteorders:v7", []),
    lerKVJson(kv, "kidelicia:alertas:v1", []),
    lerCorrecoes(kv)
  ]);
  const corrigidas = new Set(correcoes.map((c) => c.workerMsgId).filter(Boolean));

  const limite = Date.now() - 8 * 3600 * 1000;
  const sessoes = sessoesTodas.filter((s) => new Date(s.updatedAt).getTime() > limite);
  const urgentes = sessoes.filter((s) => classificarSessao(s).urg);
  const pedidosDia = pedidosSite.filter((o) => chaveDataHojeSP(new Date(o.dataPedido)) === dia);
  const totalDia = pedidosDia.reduce((a, o) => a + Number(o.totalFinal || 0), 0);
  const msgsRobo = log.filter((i) => i.tipo !== "equipe" && !i.silencioso).length;
  const msgsEquipe = log.filter((i) => i.tipo === "equipe").length;
  const clientesDia = new Set(log.map((i) => i.identificador)).size;
  const reclamantes = new Set(log.filter((i) => /reclama/i.test(`${i.etapaRobo} ${i.acaoRobo}`)).map((i) => i.identificador)).size;
  const roceiros = new Set(log.filter((i) => /roca|rural/i.test(`${i.etapaRobo} ${i.acaoRobo}`)).map((i) => i.identificador)).size;

  const cfgA = configAlertasWorker(env);
  const alertasOk = alertasConfigurados(cfgA);
  const topicoDoPainel = Boolean(RUNTIME_CONFIG.ntfyTopicoEm && String(RUNTIME_CONFIG.ntfyTopico || "").trim());
  const topicoFraco = Boolean(cfgA.ntfyTopico) && (cfgA.ntfyTopico.length < 16 || /^(kidelicia|ki-delicia|pizzaria|pizza|teste)[\w-]{0,6}$/i.test(cfgA.ntfyTopico));
  const ultimoTeste = ultimosAlertas.find((a) => a.tipo === "teste");
  const ultimoErro = ultimosAlertas[0] && !ultimosAlertas[0].ok ? ultimosAlertas[0] : null; // só se a tentativa MAIS RECENTE falhou
  const roboLigado = RUNTIME_CONFIG.roboAtivo !== false;

  const opcoesDias = [hoje, ...datas.filter((d) => d !== hoje)]
    .slice(0, 60)
    .map((d) => `<option value="${esc(d)}" ${d === dia ? "selected" : ""}>${d === hoje ? "Hoje" : esc(dataBR(d))}</option>`)
    .join("");
  const seletorDia = `<form method="GET" action="/painel" class="row"><label class="mut" for="dia">Dia</label>
    <select id="dia" name="dia" style="width:auto" onchange="this.form.action='/painel'+location.hash;this.form.submit()">${opcoesDias}</select></form>`;

  /* ---------- Página de um cliente ---------- */
  const idCliente = url.searchParams.get("cliente");
  if (idCliente) {
    const sess = sessoesTodas.find((s) => s.identificador === idCliente);
    const msgs = log.filter((i) => i.identificador === idCliente);
    const nome = sess?.clienteNome || sess?.remetenteNome || msgs[0]?.remetenteNome || idCliente;
    const c = sess ? classificarSessao(sess) : null;
    const zap = linkZap(sess?.telefonePedido || sess?.remetenteTelefone || msgs[0]?.remetenteTelefone || idCliente);
    const itens = sess?.estadoJson?.itens || [];
    const loc = sess?.estadoJson?.localizacaoCliente;
    const volta = `/painel?cliente=${encodeURIComponent(idCliente)}&dia=${dia}`;
    const corpo = `<div class="top"><div class="in"><a class="marca" href="/painel"><div class="ic">K</div><b>Ki<span>Delícia</span></b></a><a class="btn" href="/painel#agora">← Voltar</a></div></div>
<main>
${aviso ? `<div class="aviso av-ok">${esc(aviso)}</div>` : ""}
<h1>${esc(nome)}</h1>
<div class="row" style="margin-bottom:12px">${c ? `<span class="chip ${c.cor}">${esc(c.rot)}</span>` : ""}${sess?.telefonePedido ? `<span class="chip sky">${esc(sess.telefonePedido)}</span>` : ""}</div>
<div class="row" style="margin-bottom:16px">
  ${zap ? `<a class="btn bz big" href="${esc(zap)}" target="_blank" rel="noopener">Abrir no WhatsApp</a>` : ""}
  ${menuRespostas(zap, nome)}
  ${loc ? `<a class="btn big" href="https://maps.google.com/?q=${esc(loc.latitude)},${esc(loc.longitude)}" target="_blank" rel="noopener">Ver localização no mapa</a>` : ""}
  ${sess ? (c?.pausado ? formAcao("devolver_cliente", { id: idCliente }, "Devolver ao robô", "btn big", volta) : formAcao("pausar_cliente", { id: idCliente, minutos: 60 }, "Eu assumo (pausar robô 1h)", "btn big", volta)) : ""}
</div>
<div class="g c2">
  <div class="card"><h2>Carrinho</h2>${itens.length ? `<table>${itens.map((i) => `<tr><td>${esc(i.quantidade)}x ${esc(i.nome)}${i.variant_name ? ` <span class="mut">(${esc(i.variant_name)})</span>` : ""}</td><td style="text-align:right">${esc(dinheiro((i.precoUnitario || 0) * (i.quantidade || 1)))}</td></tr>`).join("")}<tr><td><b>Total</b></td><td style="text-align:right"><b>${esc(dinheiro(Number(sess?.totalAtual || 0)))}</b></td></tr></table>` : '<div class="vazio">Nada no carrinho.</div>'}
  ${sess?.estadoJson?.endereco ? `<p class="mut">Endereço: ${esc(sess.estadoJson.endereco)}</p>` : ""}${sess?.estadoJson?.pagamento ? `<p class="mut">Pagamento: ${esc(sess.estadoJson.pagamento)}</p>` : ""}</div>
  <div class="card"><div class="row sp" style="margin-bottom:10px"><h2 style="margin:0">Conversa ${ehHoje ? "de hoje" : "de " + esc(dataBR(dia))}</h2>${seletorDia.replace('action="/painel"', `action="/painel"`).replace("<form ", `<form `).replace('<select', `<input type="hidden" name="cliente" value="${esc(idCliente)}"><select`)}</div>
  <div class="lst">${msgs.length ? msgs.map((i) => blocoMensagem(i, volta, corrigidas)).join("") : '<div class="vazio">Nenhuma mensagem neste dia.</div>'}</div></div>
</div></main>`;
    return htmlPainel(corpo, `${nome} — KiDelícia`);
  }

  /* ---------- Página principal com abas ---------- */
  const volta = `/painel?dia=${dia}`;
  const nAlerta = alertasOk ? 0 : 1;
  const tabs = [
    ["agora", "Agora", urgentes.length],
    ["conversas", "Conversas", 0],
    ["pedidos", "Pedidos", 0],
    ["ensinar", "Ensinar", 0],
    ["alertas", "Alertas", nAlerta],
    ["robo", "Robô", roboLigado ? 0 : 1]
  ];
  const linkTabs = (cls) =>
    tabs.map(([id, rot, n]) => `<a href="#${id}" data-aba="${id}" class="${cls}">${icone(id)}<span>${rot}</span>${n ? `<em class="badge">${n}</em>` : ""}</a>`).join("");

  const feed = [...log].reverse().slice(0, 200).map((i) => blocoMensagem(i, volta + "#conversas", corrigidas)).join("");
  const pedidosHtml = pedidosDia
    .map((o) => `<div class="cli"><div><b>${esc(o.clienteNome || "Cliente")}</b>
      <div class="mut">${o.codigoPedido ? "#" + esc(o.codigoPedido) + " • " : ""}${o.servico === "TAKEAWAY" ? "Retirada" : "Delivery"}${o.pagamento ? " • " + esc(o.pagamento) : ""}</div>
      <div class="mut">${(o.itensOriginais || []).map((x) => esc(x.nome)).join("<br>")}</div>
      ${(o.itensAdicionados || []).length ? `<div class="mut" style="color:#86efc2">+ ${(o.itensAdicionados || []).map((x) => esc(x.nome || x)).join(", ")} (pelo WhatsApp)</div>` : ""}
      <div class="acoes"><a class="btn" href="/painel?cliente=${encodeURIComponent(o.identificador)}">Ver conversa</a></div></div>
      <div style="text-align:right"><b>${esc(dinheiro(Number(o.totalFinal || 0)))}</b><div class="mut">${esc(horaSP(o.dataPedido))}</div></div></div>`)
    .join("");

  const linhasAlertas = ultimosAlertas.slice(0, 25)
    .map((a) => `<tr><td style="width:26px">${a.ok ? "✅" : "❌"}</td><td><b>${esc(a.titulo)}</b>${a.ok ? "" : `<div style="color:#ff9fb2;font-size:13px">${esc(a.erro)}</div>`}</td><td class="mut" style="text-align:right;white-space:nowrap">${esc(dataBR(chaveDataHojeSP(new Date(a.em))).slice(0, 5))} ${esc(horaSP(a.em))}</td></tr>`)
    .join("");

  const topico = cfgA.ntfyTopico;
  const servidor = String(cfgA.ntfyServidor || "https://ntfy.sh").replace(/\/+$/, "");
  const hostNtfy = servidor.replace(/^https?:\/\//, "");

  const corpo = `
<div class="top"><div class="in">
  <a class="marca" href="/painel"><div class="ic">K</div><div><b>Ki<span>Delícia</span></b>
    <div class="status"><span class="dot ${ehHoje ? "viva" : ""}" style="background:${roboLigado ? "var(--grn)" : "var(--rose)"};color:${roboLigado ? "var(--grn)" : "var(--rose)"}"></span>${roboLigado ? "Robô ligado" : "Robô PAUSADO"} • ${ehHoje ? "ao vivo" : esc(dataBR(dia))}</div></div></a>
  <nav class="tabs" aria-label="Seções">${linkTabs("")}</nav>
  <div class="topac">
    <button class="btn ico" type="button" id="som" title="Apitar aqui no painel quando chegar reclamação ou roça" aria-label="Som do painel">🔇</button>
    <button class="btn ico" type="button" id="tema" title="Tema claro / escuro" aria-label="Trocar tema">🌓</button>
    <a class="btn ico" href="/painel/sair" title="Sair" aria-label="Sair">⏻</a>
  </div>
</div></div>
<nav class="nav" aria-label="Seções">${linkTabs("")}</nav>

<main>
${aviso ? `<div class="aviso av-ok">${esc(aviso)}</div>` : ""}
${avisoErro ? `<div class="aviso av-er">${esc(avisoErro)}</div>` : ""}
${!roboLigado ? `<div class="aviso av-er row sp"><span>O robô está pausado: ninguém está recebendo resposta automática.</span>${formAcao("robo_ligar", {}, "Ligar o robô", "btn bp", volta + "#agora")}</div>` : ""}

<section class="aba" id="agora"><span hidden data-urgentes="${urgentes.length}" data-ids="${esc(urgentes.map((s) => s.identificador + ":" + classificarSessao(s).tag).join(","))}"></span>
  <div class="hero"><div><p id="saudacao">${ehHoje ? "Bom trabalho hoje!" : ""}</p><h1 style="margin-bottom:8px">${ehHoje ? "Agora" : "Resumo de " + esc(dataBR(dia))}</h1></div>${seletorDia}</div>
  ${ehHoje ? (urgentes.length
    ? `<div class="card urg" style="margin-bottom:12px"><h2>Precisam de você (${urgentes.length})</h2><div class="lst">${urgentes.map((s) => cartaoCliente(s, volta + "#agora")).join("")}</div></div>`
    : `<div class="card" style="margin-bottom:12px"><b style="color:var(--grn)">✓ Tudo tranquilo.</b> <span class="mut">Nenhuma reclamação ou entrega na roça esperando você.</span></div>`) : ""}
  <div class="g k4" style="margin-bottom:12px">
    <div class="card kpi"><i>🧾</i><small>Pedidos do site</small><strong>${esc(dinheiro(totalDia))}</strong><span>${pedidosDia.length} pedido(s)</span></div>
    <div class="card kpi"><i>💬</i><small>Clientes no WhatsApp</small><strong>${clientesDia}</strong><span>${ehHoje ? sessoes.length + " ativos agora" : "no dia"}</span></div>
    <div class="card kpi"><i>🚨</i><small>Reclamações</small><strong style="color:${reclamantes ? "var(--rose)" : "inherit"}">${reclamantes}</strong><span>cliente(s)</span></div>
    <div class="card kpi"><i>🚜</i><small>Entregas na roça</small><strong style="color:${roceiros ? "var(--amb)" : "inherit"}">${roceiros}</strong><span>cliente(s)</span></div>
  </div>
  ${ehHoje ? `<div class="card"><div class="row sp" style="margin-bottom:10px"><h2 style="margin:0">Clientes ativos (${sessoes.length})</h2><span class="mut">🤖 ${msgsRobo} respostas do robô • 👨‍🍳 ${msgsEquipe} da equipe</span></div>
    <div class="lst">${sessoes.length ? sessoes.map((s) => cartaoCliente(s, volta + "#agora")).join("") : '<div class="vazio">Nenhuma conversa nas últimas 8 horas.</div>'}</div></div>` : ""}
</section>

<section class="aba" id="conversas">
  <div class="row sp"><h1>Conversas</h1>${seletorDia}</div>
  <div class="card">
    <input id="busca" type="search" placeholder="Buscar cliente pelo nome" aria-label="Buscar cliente" style="margin-bottom:10px">
    <div class="filtros" role="group" aria-label="Filtrar">
      <button class="on" data-f="">Todas (${log.length})</button><button data-f="reclamacao">🚨 Reclamações</button><button data-f="roca">🚜 Roça</button><button data-f="pedido">Pedidos</button><button data-f="equipe">Equipe</button>
    </div>
    <div class="lst" id="feed">${feed || '<div class="vazio">Nenhuma mensagem neste dia ainda.</div>'}</div>
    <div class="vazio" id="semres" hidden>Nada encontrado com esse filtro.</div>
  </div>
</section>

<section class="aba" id="pedidos">
  <div class="row sp"><h1>Pedidos do site</h1>${seletorDia}</div>
  <div class="card"><div class="row sp" style="margin-bottom:10px"><h2 style="margin:0">${pedidosDia.length} pedido(s)</h2><b style="font-size:20px">${esc(dinheiro(totalDia))}</b></div>
  <div class="lst">${pedidosHtml || '<div class="vazio">Nenhum pedido do site neste dia.</div>'}</div></div>
</section>

<section class="aba" id="ensinar">
  <h1>Ensinar o robô</h1>
  <p class="mut" style="margin-top:-6px">Quando o robô errar, abra a conversa e toque em <b>✏️ Corrigir o robô</b> embaixo da resposta errada. Ou escreva uma regra aqui. Vale na hora, para todos os clientes.</p>
  <div class="g c2b">
    <div class="card"><h2>Nova regra</h2>
      <form method="POST" action="/painel/acao" class="g" id="fregra"><input type="hidden" name="acao" value="nova_regra"><input type="hidden" name="volta" value="${esc(volta)}#ensinar">
        <label class="mut" for="rg">O que o robô precisa saber ou responder</label>
        <textarea id="rg" name="correcao" maxlength="800" required placeholder="Ex.: A pizza grande de calabresa custa R$ 45,00"></textarea>
        <div class="exs" aria-label="Exemplos">
          <button class="btn" type="button" data-ex="A taxa de entrega é R$ 5,00">Taxa de entrega</button>
          <button class="btn" type="button" data-ex="Acabou a pizza de ">Acabou um sabor</button>
          <button class="btn" type="button" data-ex="A pizza grande de  custa R$ ">Mudar preço</button>
          <button class="btn" type="button" data-ex="O tempo de entrega hoje é de 50 a 70 minutos.">Tempo de entrega</button>
          <button class="btn" type="button" data-ex="Não fazemos pizza meio a meio com 3 sabores, só com 2.">Regra de pedido</button>
        </div>
        <details><summary class="mut" style="cursor:pointer">Só quando o cliente perguntar algo específico (opcional)</summary>
          <input name="pergunta" maxlength="300" placeholder="Ex.: vocês aceitam cartão?" style="margin-top:8px" aria-label="Pergunta do cliente"></details>
        <button class="btn bp big" type="submit">Ensinar</button>
      </form>
      <p class="mut">Dica: preço e “acabou” mudam o cardápio do robô na hora. Para preço, escreva o nome do produto e o valor com R$.</p>
    </div>
    <div class="card"><div class="row sp" style="margin-bottom:10px"><h2 style="margin:0">O que o robô já aprendeu (${correcoes.length})</h2></div>
      <div class="lst">${correcoes.length ? correcoes.map((c, idx) => `<div class="regra"><div>
          ${c.perguntaCliente ? `<q>Cliente: “${esc(String(c.perguntaCliente).slice(0, 140))}”</q>` : ""}
          <b>${esc(c.correcaoDono)}</b>
          <div class="row" style="margin-top:6px"><span class="chip ${typeof c.novoPreco === "number" ? "amb" : c.produtoAlvo ? "sky" : "grn"}">${esc(explicarCorrecao(c))}</span>${c.criadoEm ? `<span class="mut">${esc(dataBR(chaveDataHojeSP(new Date(c.criadoEm))).slice(0, 5))}</span>` : ""}</div></div>
          <div>${formAcao("remover_correcao", { idx, chave: String(c.correcaoDono || "").slice(0, 60) }, "Apagar", "btn br", volta + "#ensinar")}</div></div>`).join("") : '<div class="vazio">Nada ainda. Quando o robô errar, toque em ✏️ Corrigir na conversa.</div>'}</div>
    </div>
  </div>
</section>

<section class="aba" id="alertas">
  <h1>Alertas no celular</h1>
  <div class="g c2b">
    <div class="card">
      <h2>Diagnóstico</h2>
      <div class="chk">
        <div><i class="${topico ? "ok-i" : "er-i"}">${topico ? "✓" : "!"}</i><span>${topico ? `Tópico configurado${topicoDoPainel ? " (salvo pelo painel)" : " (variável NTFY_TOPIC)"}${topicoFraco ? ' — <b style="color:var(--rose)">fácil de adivinhar: gere um secreto ao lado</b>' : ""}` : "<b>Falta o tópico.</b> Gere um ao lado."}</span></div>
        <div><i class="${!ultimoTeste ? "wa-i" : ultimoTeste.ok ? "ok-i" : "er-i"}">${!ultimoTeste ? "?" : ultimoTeste.ok ? "✓" : "!"}</i><span>${!ultimoTeste ? "Você ainda não fez o teste." : ultimoTeste.ok ? `Último teste enviado com sucesso (${esc(horaSP(ultimoTeste.em))}). Se o celular não tocou, o problema está no celular: veja o passo 2.` : `<b>O último teste falhou:</b> ${esc(ultimoTeste.erro)}`}</span></div>
        ${ultimoErro && ultimoErro !== ultimoTeste ? `<div><i class="er-i">!</i><span><b>Último erro:</b> ${esc(ultimoErro.erro)}</span></div>` : ""}
        <div><i class="${RUNTIME_CONFIG.alertaReclamacao !== false ? "ok-i" : "wa-i"}">${RUNTIME_CONFIG.alertaReclamacao !== false ? "✓" : "–"}</i><span>Aviso de reclamação ${RUNTIME_CONFIG.alertaReclamacao !== false ? "ligado" : "desligado"}</span></div>
        <div><i class="${RUNTIME_CONFIG.alertaRoca !== false ? "ok-i" : "wa-i"}">${RUNTIME_CONFIG.alertaRoca !== false ? "✓" : "–"}</i><span>Aviso de entrega na roça ${RUNTIME_CONFIG.alertaRoca !== false ? "ligado" : "desligado"}</span></div>
      </div>
      ${alertasOk ? `<div style="margin-top:14px" class="g">${formAcao("testar_alerta", {}, "🔔 Testar: fazer o celular apitar agora", "btn bp big", volta + "#alertas")}
        <div class="row">${formAcao("testar_alerta", { modelo: "reclamacao" }, "🚨 Simular reclamação", "btn", volta + "#alertas")}${formAcao("testar_alerta", { modelo: "roca" }, "🚜 Simular roça", "btn", volta + "#alertas")}</div></div>` : ""}
    </div>

    <div class="card">
      <h2>1. Seu tópico secreto (canal dos avisos)</h2>
      <p class="mut" style="margin-top:0">O tópico funciona como uma <b>senha</b>: quem souber o nome recebe os avisos, e se você usar um nome comum vai receber avisos de outras pessoas. Use sempre um nome gerado aqui.</p>
      ${topico ? `<div class="topico" id="topico">${esc(topico)}</div>
        <div class="row" style="margin-top:8px"><button class="btn" type="button" id="copiar">Copiar nome</button>
        <a class="btn bz" href="ntfy://${esc(hostNtfy)}/${encodeURIComponent(topico)}">Assinar no app ntfy</a>
        <a class="btn" href="${esc(servidor)}/${encodeURIComponent(topico)}" target="_blank" rel="noopener">Ver no navegador</a></div>` : ""}
      <div style="margin-top:10px">${formAcao("novo_topico", {}, topico ? "🔐 Gerar tópico secreto novo" : "🔐 Gerar meu tópico secreto", topico && !topicoFraco ? "btn" : "btn bp", volta + "#alertas")}</div>
      <details style="margin-top:8px"><summary class="mut" style="cursor:pointer">Prefiro digitar um nome</summary>
      <form method="POST" action="/painel/acao" class="row" style="margin-top:8px">
        <input type="hidden" name="acao" value="salvar_topico"><input type="hidden" name="volta" value="${esc(volta)}#alertas">
        <input id="tp" name="topico" value="" placeholder="mínimo 16 letras/números" style="flex:1;width:auto" pattern="[A-Za-z0-9_-]{16,64}" required aria-label="Novo tópico">
        <button class="btn" type="submit">Salvar</button></form></details>
      <h2 style="margin-top:18px">2. No celular</h2>
      <ol style="padding-left:18px;margin:0;display:grid;gap:6px">
        <li>Instale o app <b>ntfy</b>: <a href="https://play.google.com/store/apps/details?id=io.heckel.ntfy" target="_blank" rel="noopener">Android</a> ou <a href="https://apps.apple.com/app/ntfy/id1625396347" target="_blank" rel="noopener">iPhone</a>.</li>
        <li><b>Apague os tópicos antigos</b> no app (segure o dedo em cima → excluir/unsubscribe). Assim você para de receber avisos de outras pessoas.</li>
        <li>No celular, toque em <b>Assinar no app ntfy</b> acima, ou no app toque em <b>+</b> e digite <b>exatamente</b> o nome do tópico${hostNtfy !== "ntfy.sh" ? ` (servidor: ${esc(hostNtfy)})` : ""}. Toque em <b>Subscribe</b>.</li>
        <li><b>Android:</b> Configurações → Apps → ntfy → Notificações: deixe tudo <b>permitido com som</b> e ligue “Ignorar Não perturbe”. Em Bateria, escolha <b>Sem restrições</b>.</li>
        <li><b>iPhone:</b> Ajustes → Notificações → ntfy: ligue <b>Permitir</b>, <b>Sons</b> e <b>Alertas</b>.</li>
        <li>Volte aqui e toque em <b>Testar</b>.</li>
      </ol>
    </div>
  </div>

  <div class="g c2b" style="margin-top:12px">
    <div class="card"><h2>Quando avisar</h2><div class="g">
      <div class="sw"><span><b>🚨 Reclamação</b><br><span class="mut">Atraso, pedido errado, frio, faltando, cobrança</span></span>${formAcao("alternar_reclamacao", {}, RUNTIME_CONFIG.alertaReclamacao !== false ? "Ligado" : "Desligado", "btn pill " + (RUNTIME_CONFIG.alertaReclamacao !== false ? "bz" : ""), volta + "#alertas")}</div>
      <div class="sw"><span><b>🚜 Entrega na roça</b><br><span class="mut">Roça, sítio, fazenda, chácara, córrego, povoado, e a localização</span></span>${formAcao("alternar_roca", {}, RUNTIME_CONFIG.alertaRoca !== false ? "Ligado" : "Desligado", "btn pill " + (RUNTIME_CONFIG.alertaRoca !== false ? "bz" : ""), volta + "#alertas")}</div>
    </div></div>
    <div class="card"><h2>Últimos avisos enviados</h2>${linhasAlertas ? `<table>${linhasAlertas}</table>` : '<div class="vazio">Nenhum aviso ainda.</div>'}</div>
  </div>
</section>

<section class="aba" id="robo">
  <h1>Robô</h1>
  <div class="g c2b">
    <div class="card"><h2>Atendimento automático</h2>
      <div class="sw"><span><b>${roboLigado ? "Robô ligado" : "Robô pausado"}</b><br><span class="mut">${roboLigado ? "Respondendo todos os clientes automaticamente." : "Ninguém recebe resposta automática."}</span></span>
      ${roboLigado ? formAcao("robo_pausar", {}, "Pausar robô", "btn br pill", volta + "#robo") : formAcao("robo_ligar", {}, "Ligar robô", "btn bz pill", volta + "#robo")}</div>
      <div class="sw" style="margin-top:8px"><span><b>Pausar quando eu responder</b><br><span class="mut">Se você ou a equipe escrever para o cliente, o robô fica quieto com ele por ${esc(RUNTIME_CONFIG.minutosPausaEquipe || 20)} min.</span></span>
      ${formAcao("alternar_pausa_auto", {}, RUNTIME_CONFIG.pausaAutoEquipe !== false ? "Ligado" : "Desligado", "btn pill " + (RUNTIME_CONFIG.pausaAutoEquipe !== false ? "bz" : ""), volta + "#robo")}</div>
      <form method="POST" action="/painel/acao" class="row" style="margin-top:8px"><input type="hidden" name="acao" value="minutos_pausa"><input type="hidden" name="volta" value="${esc(volta)}#robo">
        <label for="mp" class="mut" style="flex:1">Minutos de pausa</label>
        <select id="mp" name="minutos" style="width:auto">${[10, 15, 20, 30, 45, 60, 90, 120].map((m) => `<option ${Number(RUNTIME_CONFIG.minutosPausaEquipe || 20) === m ? "selected" : ""}>${m}</option>`).join("")}</select>
        <button class="btn" type="submit">Salvar</button></form>
    </div>
    <div class="card"><h2>Aviso do dia</h2>
      <p class="mut" style="margin-top:0">O robô avisa os clientes sobre isso, por exemplo: “Hoje sem entrega na roça”, “Acabou a calabresa” ou “Fechamos às 22h”.</p>
      <form method="POST" action="/painel/acao" class="g"><input type="hidden" name="acao" value="salvar_aviso"><input type="hidden" name="volta" value="${esc(volta)}#robo">
        <textarea name="aviso" maxlength="400" placeholder="Deixe vazio para nenhum aviso">${esc(RUNTIME_CONFIG.avisoTemporario || "")}</textarea>
        <div class="row"><button class="btn bp" type="submit">Salvar aviso</button>${RUNTIME_CONFIG.avisoTemporario ? formAcao("salvar_aviso", { aviso: "" }, "Apagar aviso", "btn", volta + "#robo") : ""}</div></form>
    </div>
  </div>
  <div class="card" style="margin-top:12px"><h2>⚡ Respostas rápidas (WhatsApp)</h2>
    <p class="mut" style="margin-top:0">Aparecem no botão “Resposta rápida” de cada cliente e já abrem o WhatsApp com o texto pronto. Uma por linha. Use <b>{nome}</b> para o nome do cliente.</p>
    <form method="POST" action="/painel/acao" class="g"><input type="hidden" name="acao" value="salvar_respostas"><input type="hidden" name="volta" value="${esc(volta)}#robo">
      <textarea name="respostas" rows="7" maxlength="3000">${esc(respostasProntas().join("\n"))}</textarea>
      <div class="row"><button class="btn bp" type="submit">Salvar respostas</button>${Array.isArray(RUNTIME_CONFIG.respostasProntas) && RUNTIME_CONFIG.respostasProntas.length ? formAcao("salvar_respostas", { respostas: "" }, "Voltar ao padrão", "btn", volta + "#robo") : ""}</div></form>
  </div>
</section>
<footer>Dados reais do seu Worker • histórico de 60 dias • <span id="relogio"></span></footer>
</main>

<script>{
const abas=[...document.querySelectorAll("section.aba")].map(s=>s.id);
const mostrar=()=>{let a=location.hash.slice(1);if(!abas.includes(a))a="agora";
  for(const s of document.querySelectorAll("section.aba"))s.classList.toggle("on",s.id===a);
  for(const l of document.querySelectorAll("[data-aba]"))l.classList.toggle("on",l.dataset.aba===a);};
addEventListener("hashchange",()=>{mostrar();scrollTo(0,0)});mostrar();

let filtro="";const busca=document.getElementById("busca");
const aplicar=()=>{const q=(busca?.value||"").trim().toLowerCase();let n=0;
  for(const m of document.querySelectorAll("#feed .msg")){const ok=(!filtro||(m.dataset.tag||"").split(" ").includes(filtro))&&(!q||(m.dataset.nome||"").includes(q));m.hidden=!ok;if(ok)n++}
  const sr=document.getElementById("semres");if(sr)sr.hidden=n>0||!document.querySelector("#feed .msg");};
for(const b of document.querySelectorAll(".filtros button"))b.addEventListener("click",()=>{filtro=b.dataset.f;
  for(const x of document.querySelectorAll(".filtros button"))x.classList.toggle("on",x===b);aplicar();});
busca?.addEventListener("input",aplicar);

document.getElementById("copiar")?.addEventListener("click",async e=>{try{await navigator.clipboard.writeText(document.getElementById("topico").textContent.trim());e.target.textContent="Copiado ✓"}catch{e.target.textContent="Selecione e copie"}});

try{const u=new URL(location.href);if(u.searchParams.has("ok")||u.searchParams.has("erro")){u.searchParams.delete("ok");u.searchParams.delete("erro");history.replaceState(null,"",u.pathname+u.search+u.hash)}}catch{}
const ehHoje=${ehHoje ? "true" : "false"};
const relogio=()=>{const r=document.getElementById("relogio");if(r)r.textContent="atualizado às "+new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})};relogio();
const h=new Date().getHours();const sd=document.getElementById("saudacao");if(sd&&ehHoje)sd.textContent=(h<12?"Bom dia":h<18?"Boa tarde":"Boa noite")+", bom atendimento! 🍕";

for(const b of document.querySelectorAll("[data-ex]"))b.addEventListener("click",()=>{const t=document.getElementById("rg");t.value=b.dataset.ex;t.focus();const p=t.value.indexOf("  ");if(p>=0)t.setSelectionRange(p+1,p+1)});
/* Tema claro/escuro */
document.getElementById("tema")?.addEventListener("click",()=>{const n=document.documentElement.dataset.tema==="escuro"?"claro":"escuro";document.documentElement.dataset.tema=n;try{localStorage.setItem("kd_tema",n)}catch{}});

/* Som no painel (o navegador só deixa tocar depois de um toque seu) */
let ctx=null;let somLigado=false;try{somLigado=localStorage.getItem("kd_som")==="1"}catch{}
const btSom=document.getElementById("som");
const toast=t=>{const d=document.createElement("div");d.className="toast";d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2600)};
const bip=(vezes=3)=>{try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();ctx.resume();let t=ctx.currentTime;
  for(let i=0;i<vezes;i++){for(const [f,d] of [[880,.16],[1320,.22]]){const o=ctx.createOscillator(),g=ctx.createGain();o.type="square";o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.25,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+d+.02);t+=d+.04}t+=.18}}catch{}};
const pintarSom=()=>{if(!btSom)return;btSom.textContent=somLigado?"🔊":"🔇";btSom.classList.toggle("somon",somLigado)};pintarSom();
btSom?.addEventListener("click",()=>{somLigado=!somLigado;try{localStorage.setItem("kd_som",somLigado?"1":"0")}catch{}pintarSom();if(somLigado){bip(1);toast("Som ligado: o painel apita quando chegar reclamação ou roça")}else toast("Som do painel desligado")});
if(somLigado)addEventListener("pointerdown",()=>{try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();ctx.resume()}catch{}},{once:true});

/* Atualiza sozinho a cada 20 s sem recarregar a página (o som continua funcionando) */
const contarUrg=d=>Number((d.querySelector("[data-urgentes]")||{}).dataset?.urgentes||0);
const assinatura=d=>(d.querySelector("[data-urgentes]")||{}).dataset?.ids||"";
let idsAntes=assinatura(document);
if(somLigado&&ehHoje&&contarUrg(document)>0){try{if(sessionStorage.getItem("kd_ids")!==idsAntes)bip()}catch{}}
try{sessionStorage.setItem("kd_ids",idsAntes)}catch{}
async function atualizar(){
  const ativo=document.activeElement;
  if(document.hidden||(ativo&&/INPUT|TEXTAREA|SELECT/.test(ativo.tagName))||document.querySelector("details[open]"))return;
  try{const r=await fetch(location.pathname+location.search,{cache:"no-store",credentials:"same-origin"});if(!r.ok||r.redirected)return;
    const doc=new DOMParser().parseFromString(await r.text(),"text/html");if(!doc.querySelector("main"))return;
    const ids=assinatura(doc);const novos=ids.split(",").filter(x=>x&&!idsAntes.split(",").includes(x));
    for(const sel of ["section#agora","section#pedidos",".tabs",".nav",".top .status"]){const a=document.querySelector(sel),b=doc.querySelector(sel);if(a&&b){const on=a.classList.contains("on");a.innerHTML=b.innerHTML;if(on)a.classList.add("on")}}
    const fa=document.getElementById("feed"),fb=doc.getElementById("feed");if(fa&&fb){fa.innerHTML=fb.innerHTML;aplicar()}
    mostrar();relogio();document.title=doc.title;
    if(novos.length){if(somLigado)bip();toast("🚨 Novo cliente precisando de você!");if(navigator.vibrate)navigator.vibrate([300,120,300])}
    idsAntes=ids;try{sessionStorage.setItem("kd_ids",ids)}catch{}
  }catch{}
}
if(ehHoje)setInterval(atualizar,20000);
}</script>`;

  return htmlPainel(corpo, urgentes.length && ehHoje ? `(${urgentes.length}) Painel KiDelícia` : "Painel KiDelícia");
}

async function executarAcaoPainel(form, env, kv) {
  const acao = String(form.get("acao") || "");
  const id = String(form.get("id") || "").trim();
  const chamarAdmin = (rota, corpo) =>
    atenderRotasAdmin(rota, "POST", new Request("https://painel.local" + rota, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) }), env);

  switch (acao) {
    case "robo_ligar":
      await salvarRuntimeConfig(kv, { roboAtivo: true });
      return ["ok", "Robô ligado. Ele volta a responder os clientes."];
    case "robo_pausar":
      await salvarRuntimeConfig(kv, { roboAtivo: false });
      return ["ok", "Robô pausado. Nenhum cliente recebe resposta automática até você ligar de novo."];
    case "alternar_pausa_auto":
      await salvarRuntimeConfig(kv, { pausaAutoEquipe: RUNTIME_CONFIG.pausaAutoEquipe === false });
      return ["ok", "Configuração salva."];
    case "minutos_pausa": {
      const m = Math.max(5, Math.min(240, Number(form.get("minutos")) || 20));
      await salvarRuntimeConfig(kv, { minutosPausaEquipe: m });
      return ["ok", `Pausa ajustada para ${m} minutos.`];
    }
    case "salvar_aviso": {
      const aviso = String(form.get("aviso") || "").trim().slice(0, 400);
      await salvarRuntimeConfig(kv, { avisoTemporario: aviso });
      return ["ok", aviso ? "Aviso do dia salvo. O robô já vai usar." : "Aviso do dia apagado."];
    }
    case "alternar_reclamacao":
      await salvarRuntimeConfig(kv, { alertaReclamacao: RUNTIME_CONFIG.alertaReclamacao === false });
      return ["ok", "Aviso de reclamação " + (RUNTIME_CONFIG.alertaReclamacao !== false ? "ligado." : "desligado.")];
    case "alternar_roca":
      await salvarRuntimeConfig(kv, { alertaRoca: RUNTIME_CONFIG.alertaRoca === false });
      return ["ok", "Aviso de entrega na roça " + (RUNTIME_CONFIG.alertaRoca !== false ? "ligado." : "desligado.")];
    case "salvar_topico": {
      const t = String(form.get("topico") || "").trim();
      if (!/^[A-Za-z0-9_-]{16,64}$/.test(t)) return ["erro", "Use de 16 a 64 letras, números, - ou _ (sem espaço nem acento). Nome curto é fácil de adivinhar."];
      await salvarRuntimeConfig(kv, { ntfyTopico: t, ntfyTopicoEm: Date.now() });
      return ["ok", "Tópico salvo! Apague o antigo no app ntfy, assine este novo e toque em Testar."];
    }
    case "novo_topico": {
      const letras = "abcdefghijkmnpqrstuvwxyz23456789";
      const bytes = crypto.getRandomValues(new Uint8Array(20));
      const t = "kd-" + [...bytes].map((b) => letras[b % 32]).join("");
      await salvarRuntimeConfig(kv, { ntfyTopico: t, ntfyTopicoEm: Date.now() });
      return ["ok", "Tópico secreto novo criado! No celular: apague o tópico antigo no app ntfy, toque em “Assinar no app ntfy” e depois em Testar."];
    }
    case "salvar_respostas": {
      const linhas = String(form.get("respostas") || "")
        .split(/\r?\n/)
        .map((l) => l.trim().slice(0, 300))
        .filter(Boolean)
        .slice(0, 15);
      await salvarRuntimeConfig(kv, { respostasProntas: linhas });
      return ["ok", linhas.length ? "Respostas rápidas salvas." : "Respostas rápidas voltaram ao padrão."];
    }
    case "testar_alerta": {
      const modelo = String(form.get("modelo") || "");
      let alerta = alertaDeTeste();
      if (modelo === "reclamacao")
        alerta = { tipo: "teste", titulo: "🚨 RECLAMAÇÃO (simulação) — Maria", mensagem: "Cliente: \"Meu pedido chegou frio e faltando a coca\". Isto é só um teste do painel.", prioridade: 5, tags: ["rotating_light"] };
      if (modelo === "roca")
        alerta = { tipo: "teste", titulo: "🚜 ENTREGA NA ROÇA (simulação) — João", mensagem: "Cliente mora no Córrego Fundo e vai mandar a localização. Isto é só um teste do painel.", prioridade: 4, tags: ["tractor"] };
      const r = await enviarAlertasCelular([alerta], configAlertasWorker(env));
      await registrarAlertasKV(kv, r.resultados, { nome: "Teste" });
      return r.enviados
        ? ["ok", "Aviso de teste enviado! Se o celular não tocar em até 30 segundos, confira o passo 2."]
        : ["erro", "Não foi possível enviar: " + (r.erros.join(" | ") || "erro desconhecido")];
    }
    case "corrigir_msg":
    case "nova_regra": {
      const correcaoDono = String(form.get("correcao") || "").trim().slice(0, 800);
      if (correcaoDono.length < 3) return ["erro", "Escreva a correção."];
      const perguntaCliente = String(form.get("pergunta") || "").trim().slice(0, 500);
      const auto = detectarAlvoEPrecoWorker(correcaoDono, perguntaCliente);
      const nova = {
        id: "p" + Date.now().toString(36),
        perguntaCliente,
        respostaAntiga: String(form.get("resposta") || "").slice(0, 1000),
        correcaoDono,
        produtoAlvo: auto.produtoAlvo,
        varianteAlvo: auto.varianteAlvo,
        novoPreco: auto.novoPreco,
        workerMsgId: String(form.get("msgId") || "") || undefined,
        criadoEm: new Date().toISOString()
      };
      const lista = await lerCorrecoes(kv);
      await salvarCorrecoes(kv, [nova, ...lista]);
      return ["ok", "Robô corrigido ✓ " + explicarCorrecao(nova) + ". Já vale para os próximos clientes."];
    }
    case "remover_correcao": {
      const lista = await lerCorrecoes(kv);
      const idx = Number(form.get("idx"));
      const chave = String(form.get("chave") || "");
      const pos = lista[idx] && String(lista[idx].correcaoDono || "").slice(0, 60) === chave ? idx : lista.findIndex((c) => String(c.correcaoDono || "").slice(0, 60) === chave);
      if (pos < 0) return ["erro", "Essa correção já tinha sido apagada."];
      lista.splice(pos, 1);
      await salvarCorrecoes(kv, lista);
      return ["ok", "Correção apagada. O robô voltou a responder como antes nesse ponto."];
    }
    case "pausar_cliente": {
      if (!id) return ["erro", "Cliente não encontrado."];
      await chamarAdmin("/admin/pause", { identificador: id, minutos: Number(form.get("minutos")) || 60 });
      return ["ok", "Pronto: o robô não vai responder esse cliente por 1 hora. Pode falar com ele no WhatsApp."];
    }
    case "devolver_cliente": {
      if (!id) return ["erro", "Cliente não encontrado."];
      await chamarAdmin("/admin/release", { identificador: id });
      return ["ok", "Cliente devolvido ao robô."];
    }
    default:
      return ["erro", "Ação desconhecida."];
  }
}

async function atenderPainelDono(caminho, metodo, request, env) {
  const senha = String(env?.PAINEL_SENHA || "").trim();
  if (!senha) return telaLoginPainel("", true);
  const kv = localizarKV(env);
  try {
    await sincronizarCorrecoesDoPainel(env, kv); // carrega a config salva (robô, alertas, aviso)
  } catch {}

  if (caminho === "/painel/entrar" && metodo === "POST") {
    const form = await request.formData().catch(() => null);
    if (String(form?.get("senha") || "") !== senha) {
      await new Promise((r) => setTimeout(r, 800));
      return telaLoginPainel("Senha incorreta. Tente de novo.");
    }
    return new Response(null, {
      status: 303,
      headers: {
        Location: "/painel",
        "Set-Cookie": `${PAINEL_COOKIE}=${await tokenPainel(senha)}; Path=/painel; Max-Age=${60 * 86400}; HttpOnly; Secure; SameSite=Lax`
      }
    });
  }
  if (caminho === "/painel/sair") {
    return new Response(null, {
      status: 303,
      headers: { Location: "/painel", "Set-Cookie": `${PAINEL_COOKIE}=; Path=/painel; Max-Age=0; HttpOnly; Secure; SameSite=Lax` }
    });
  }
  if (lerCookie(request, PAINEL_COOKIE) !== (await tokenPainel(senha))) {
    return telaLoginPainel();
  }

  if (caminho === "/painel/acao" && metodo === "POST") {
    const form = await request.formData().catch(() => new FormData());
    let tipo = "erro";
    let msg = "Algo deu errado.";
    try {
      [tipo, msg] = await executarAcaoPainel(form, env, kv);
    } catch (e) {
      msg = "Erro: " + String(e?.message || e);
    }
    let volta = String(form.get("volta") || "/painel#agora");
    if (!volta.startsWith("/painel")) volta = "/painel#agora";
    const [semHash, hash = ""] = volta.split("#");
    const destino = new URL(semHash, "https://x.local");
    destino.searchParams.set(tipo === "ok" ? "ok" : "erro", msg);
    return new Response(null, { status: 303, headers: { Location: destino.pathname + destino.search + (hash ? "#" + hash : "") } });
  }

  return montarPainelDono(request, env, kv);
}
// PAINEL-FIM

/* SERVIDOR PRINCIPAL DO WORKER */
async function atenderRequisicaoInterna(request, env, telemetriaOut) {
    let etapaErro = "recebimento";
    try {
      const url = new URL(request.url);
      const caminho = url.pathname.replace(/\/+$/, "") || "/";
      const metodo = request.method.toUpperCase();

      if (metodo === "OPTIONS") {
        return new Response(null, { status: 204, headers: CORS });
      }
      if (caminho === "/" || caminho === "/health") {
        return out({
          ok: true,
          servidor: "KiDelícia",
          status: "online",
          adminApi: true,
          modelo: GEMINI_MODEL
        });
      }
      if (caminho === "/painel" || caminho.startsWith("/painel/")) {
        return await atenderPainelDono(caminho, metodo, request, env);
      }
      if (caminho.startsWith("/admin/")) {
        const respAdmin = await atenderRotasAdmin(caminho, metodo, request, env);
        if (respAdmin) return respAdmin;
      }
      if (caminho !== "/whatsauto") {
        return out({ ok: false, erro: "Rota não encontrada" }, 404);
      }
      if (metodo === "GET") {
        return out({ ok: true, rota: "WhatsAuto conectada" });
      }
      if (metodo !== "POST") {
        return out({ ok: false, erro: "Método não permitido" }, 405);
      }

      etapaErro = "leitura da mensagem";
      const kvPre = localizarKV(env);
      await sincronizarCorrecoesDoPainel(env, kvPre);
      const body = await lerCorpo(request);
      const mensagem = obterMensagem(body);
      const identificador = extrairIdentificadorConversa(body);
      const kv = localizarKV(env);
      const chave = "chat:v7:" + identificador;
      telemetriaOut.body = body;
      telemetriaOut.identificador = identificador;
      telemetriaOut.kv = kv;
      telemetriaOut.chave = chave;
      telemetriaOut.mensagemCliente =
        mensagem ||
        (body.latitude !== undefined ? `[Localização GPS: ${body.latitude}, ${body.longitude}]` : "") ||
        (body.image ? "[Comprovante / Imagem enviada]" : "") ||
        (body.audio ? "[Áudio enviado]" : "[Mensagem recebida]");

      let estado = (await lerEstado(kv, chave)) || novoEstado(identificador);
      try {
        telemetriaOut.estadoAntes = JSON.parse(JSON.stringify(estado));
      } catch {
        telemetriaOut.estadoAntes = null;
      }
      estado.itens ||= [];
      estado.historicoIA ||= [];
      estado.observacoes ||= [];
      estado.identificadorConversa ||= identificador;
      estado.telefonePedido ||= "";
      estado.atendimentoHumano ??= false;
      estado.modoAdicaoSite ??= false;
      const texto = limpar(mensagem);

      /* 0. DETECÇÃO AUTOMÁTICA DE MENSAGEM DA EQUIPE (DONO / ATENDENTES NO WHATSAPP) */
      if (ehMensagemDaEquipeWorker(body)) {
        if (ehEcoDoProprioRoboWorker(mensagem)) {
          telemetriaOut.ignorarLog = true;
          return out({ ok: true, silent: true, action: "eco_robo" });
        }
        const mins = Math.max(1, Math.min(240, Number(RUNTIME_CONFIG.minutosPausaEquipe || 20)));
        if (RUNTIME_CONFIG.pausaAutoEquipe !== false) {
          estado.pausadoEquipeAte = Date.now() + mins * 60000;
          estado.atendimentoHumano = true;
          estado.motivoHumano = "equipe";
        }
        estado.ultimoAtendente = String(body.agent_name || body.atendente || body.pushName || "Equipe").trim();
        estado.inicioEnviado = true;
        await salvarEstado(kv, chave, estado);
        telemetriaOut.tipo = "equipe";
        telemetriaOut.atendente = estado.ultimoAtendente;
        telemetriaOut.acaoExecutada = "equipe_respondeu";
        return out({ ok: true, silent: true, action: "equipe_respondeu" });
      }

      /* 0.1. RETOMADA AUTOMÁTICA APÓS EXPIRAR PAUSA DA EQUIPE */
      if (estado.pausadoEquipeAte && Date.now() >= estado.pausadoEquipeAte) {
        estado.pausadoEquipeAte = null;
        if (estado.motivoHumano === "equipe") {
          estado.atendimentoHumano = false;
        }
      }

      /* 0.2. PAUSA GLOBAL OU PAUSA ATIVA DA EQUIPE (REGISTRA TUDO SOZINHO SEM INTERROMPER) */
      if (RUNTIME_CONFIG.roboAtivo === false) {
        await salvarEstado(kv, chave, estado);
        telemetriaOut.silencioso = true;
        telemetriaOut.acaoExecutada = "robo_pausado_global";
        return out({ ok: true, silent: true, action: "robo_pausado_global" });
      }

      if (estado.pausadoEquipeAte && Date.now() < estado.pausadoEquipeAte) {
        if (ehPedidoSite(mensagem)) {
          const dadosSitePausa = extrairDadosPedidoSite(mensagem);
          await sincronizarPedidoSiteComOlaClick(dadosSitePausa, env);
          estado.pedidoSite = dadosSitePausa;
          telemetriaOut.eventoSite = "identificado";
        }
        await salvarEstado(kv, chave, estado);
        telemetriaOut.silencioso = true;
        telemetriaOut.acaoExecutada = "equipe_atendendo";
        return out({ ok: true, silent: true, action: "equipe_atendendo" });
      }

      /* 1. IDENTIFICAÇÃO AUTOMÁTICA DE PEDIDOS CAÍDOS DO SITE */
      if (ehPedidoSite(mensagem)) {
        const dadosSite = extrairDadosPedidoSite(mensagem);
        await sincronizarPedidoSiteComOlaClick(dadosSite, env);
        estado.pedidoSite = dadosSite;
        estado.inicioEnviado = true;
        estado.aguardando = null;
        estado.etapa = "conversa";
        estado.modoAdicaoSite = false;
        if (dadosSite.nome && !estado.nome) estado.nome = dadosSite.nome;
        if (dadosSite.telefone && !estado.telefonePedido) estado.telefonePedido = dadosSite.telefone;
        if (dadosSite.endereco && !estado.endereco) estado.endereco = dadosSite.endereco;
        if (dadosSite.servico && !estado.servico) estado.servico = dadosSite.servico;
        if (dadosSite.pagamento && !estado.pagamento) estado.pagamento = dadosSite.pagamento;

        await salvarEstado(kv, chave, estado);
        return out({ reply: formatarMensagem(respostaRecebimentoSite(dadosSite)) });
      }

      /* 2. MÍDIAS */
      const localizacaoRecebida = extrairLocalizacao(body);
      const tipoMidia = detectarTipoMidia(body, mensagem);
      if (tipoMidia === "audio") {
        return out({ reply: formatarMensagem(respostaAudio()) });
      }
      if (tipoMidia === "imagem") {
        return out({ reply: formatarMensagem(respostaImagem()) });
      }

      /* 3. CLIENTE INDO BUSCAR */
      if (estaIndoBuscar(mensagem)) {
        return out({ reply: formatarMensagem("Tá bom, esperamos você aqui! 🍕🧡") });
      }

      /* 4. CANCELAMENTO E REINÍCIO */
      if (["cancelar pedido", "cancelar", "reiniciar atendimento", "recomecar"].includes(texto)) {
        if (estado.modoAdicaoSite && estado.pedidoSite?.recebido && estado.itens.length > 0) {
          estado.itens = [];
          estado.modoAdicaoSite = false;
          estado.aguardando = null;
          estado.etapa = "conversa";
          await salvarEstado(kv, chave, estado);
          return out({
            reply: formatarMensagem(
              "Tudo bem! Cancelei a inclusão dos itens extras. Seu pedido original feito no site continua confirmado normalmente! 🧡"
            )
          });
        }
        estado = novoEstado(identificador);
        estado.inicioEnviado = true;
        await salvarEstado(kv, chave, estado);
        return out({ reply: formatarMensagem(mensagemInicial()) });
      }

      /* 5. RECLAMAÇÃO EM DETALHE */
      if (estado.aguardando?.tipo === "detalhe_reclamacao" && mensagem) {
        registrarReclamacao(estado, mensagem);
        await salvarEstado(kv, chave, estado);
        return out({ reply: formatarMensagem(respostaReclamacaoRegistrada()) });
      }

      /* 6. CLIENTE DA ROÇA / ZONA RURAL */
      const rocaMencionada = mencionouRoca(mensagem);
      const rocaEmAndamento = estado.aguardando?.tipo === "localizacao_roca";
      if (!estado.taxaPendente && (rocaMencionada || rocaEmAndamento || localizacaoRecebida)) {
        estado.servico = "DELIVERY";
        estado.taxaEntrega = null;
        estado.atendimentoHumano = false;
        if (localizacaoRecebida) estado.localizacaoCliente = localizacaoRecebida;
        if (estado.localizacaoCliente) {
          const respostaRoca = continuarAposLocalizacao(estado);
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem(respostaRoca) });
        }
        estado.aguardando = { tipo: "localizacao_roca" };
        await salvarEstado(kv, chave, estado);
        return out({
          reply: formatarMensagem(
            rocaMencionada
              ? "Poderia mandar a localização?"
              : "Para verificarmos a taxa de entrega da sua região, preciso que envie sua localização atual pelo WhatsApp. Toque no clipe ou no sinal de +, escolha Localização e envie sua localização atual."
          )
        });
      }

      /* 7. ATENDIMENTO HUMANO */
      if (estado.atendimentoHumano && !/novo pedido|quero pedir/.test(texto)) {
        return out({ reply: formatarMensagem(mensagemHumano(estado)) });
      }

      if (!mensagem && !localizacaoRecebida) {
        return out({ reply: formatarMensagem("Não consegui ler sua mensagem. Pode enviar novamente?") });
      }

      /* 8. CLIENTE AVISOU QUE PEDIU NO SITE SEM COLAR O RESUMO */
      if (!estado.pedidoSite?.recebido && mencionouPedidoFeitoNoSite(mensagem)) {
        estado.inicioEnviado = true;
        estado.pedidoSite = {
          recebido: true,
          em: new Date().toISOString(),
          resumo: mensagem,
          codigo: "",
          olaOrderId: "",
          publicId: "",
          dailyNumber: "",
          nome: estado.nome || "",
          telefone: normalizarTelefoneDigitado(mensagem) || estado.telefonePedido || "",
          endereco: estado.endereco || "",
          servico: "DELIVERY",
          pagamento: detectarPagamento(mensagem) || "",
          subtotal: null,
          taxaEntrega: null,
          totalOriginal: null,
          total: null,
          itensTexto: [],
          itensAdicionados: []
        };
        await sincronizarPedidoSiteComOlaClick(estado.pedidoSite, env);
        estado.modoAdicaoSite = true;
        await salvarEstado(kv, chave, estado);
      }

      /* 9. RECLAMAÇÕES (antes da saudação: reclamação na 1ª mensagem também conta) */
      const emColetaDados = ["nome", "endereco", "telefone"].includes(estado.etapa);
      if (mensagem && !emColetaDados && ehReclamacao(mensagem)) {
        estado.aguardando = { tipo: "detalhe_reclamacao" };
        estado.inicioEnviado = true;
        await salvarEstado(kv, chave, estado);
        return out({ reply: formatarMensagem(respostaReclamacaoInicio()) });
      }

      /* 10. MENSAGEM INICIAL */
      const podeReexibirSaudacao =
        pediuSaudacao(mensagem) &&
        !(estado.itens || []).length &&
        !estado.aguardando &&
        estado.etapa === "conversa" &&
        !estado.pedidoSite?.recebido;

      if (!estado.inicioEnviado || podeReexibirSaudacao) {
        estado.inicioEnviado = true;
        await salvarEstado(kv, chave, estado);
        return out({ reply: formatarMensagem(mensagemInicial()) });
      }

      /* 11. PEDIDO FINALIZADO / NOVO PEDIDO SEPARADO */
      if (estado.etapa === "pedido_finalizado") {
        if (/novo pedido|outro pedido separado|fazer outro pedido/.test(texto)) {
          estado = novoEstado(identificador);
          estado.inicioEnviado = true;
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem("Claro! Vamos começar um novo pedido. O que você gostaria de pedir?") });
        }
        estado.etapa = "conversa";
        estado.itens = [];
      }

      if (estado.pedidoSite?.recebido && /novo pedido separado|outro pedido separado/.test(texto)) {
        estado = novoEstado(identificador);
        estado.inicioEnviado = true;
        await salvarEstado(kv, chave, estado);
        return out({ reply: formatarMensagem("Combinado! Vamos montar um novo pedido separado. O que você gostaria de pedir?") });
      }

      /* 12. ATALHOS SITE E ATENDIMENTO VIRTUAL */
      if (pediuSite(mensagem)) {
        return out({ reply: formatarMensagem(`Claro! Aqui está nosso site para fazer seu pedido:\n${SITE_URL}`) });
      }
      if (pediuAtendimentoVirtual(mensagem)) {
        estado.inicioEnviado = true;
        await salvarEstado(kv, chave, estado);
        return out({
          reply: formatarMensagem(
            "Perfeito! Você está no atendimento virtual da KiDelícia. 🍕\n\nPode me dizer o que gostaria de pedir ou perguntar qualquer dúvida! Como posso ajudar?"
          )
        });
      }

      /* 13. CARDÁPIO E CATEGORIAS */
      etapaErro = "consulta ao cardápio";
      const cardapio = await obterCardapio(env);

      if (pediuBebidas(mensagem)) {
        if (estado.aguardando?.tipo === "mais_produtos") estado.aguardando = null;
        await salvarEstado(kv, chave, estado);
        return out({ reply: formatarMensagem(montarListaBebidas()) });
      }
      if (pediuCardapioCompleto(mensagem)) {
        return out({ reply: formatarMensagem(montarCardapioCompleto(cardapio)) });
      }
      if (pediuCardapio(mensagem)) {
        return out({ reply: formatarMensagem(montarMenuCategorias(cardapio)) });
      }
      if (pediuPizzasDoces(mensagem)) {
        if (estado.aguardando?.tipo === "ver_pizzas_doces") estado.aguardando = null;
        await salvarEstado(kv, chave, estado);
        return out({ reply: formatarMensagem(montarListaPizzas(cardapio, true)) });
      }
      if (pediuPizzas(mensagem)) {
        estado.aguardando = { tipo: "ver_pizzas_doces" };
        await salvarEstado(kv, chave, estado);
        return out({ reply: formatarMensagem(montarListaPizzas(cardapio, false)) });
      }
      if (pediuLanches(mensagem)) {
        if (estado.aguardando?.tipo === "mais_produtos") estado.aguardando = null;
        await salvarEstado(kv, chave, estado);
        return out({ reply: formatarMensagem(montarListaLanches(cardapio)) });
      }
      const categoriaDireta = montarListaCategoria(cardapio, mensagem);
      if (categoriaDireta) {
        if (estado.aguardando?.tipo === "mais_produtos") estado.aguardando = null;
        await salvarEstado(kv, chave, estado);
        return out({ reply: formatarMensagem(categoriaDireta) });
      }

      /* 14. PIZZA 2 SABORES E CONFIGURAÇÃO DE PRODUTOS */
      if (perguntouMeiaAMeia(mensagem)) {
        const resp2Sab = await iniciarPizzaDoisSabores("", 1, estado, env, cardapio);
        await salvarEstado(kv, chave, estado);
        return out({
          reply: formatarMensagem(`Sim! Fazemos *Pizza 2 Sabores* (meia a meia)! 🍕\n\n${resp2Sab}`)
        });
      }

      if (estado.aguardando?.tipo === "ver_pizzas_doces") {
        if (respostaSim(mensagem)) {
          estado.aguardando = null;
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem(montarListaPizzas(cardapio, true)) });
        }
        if (respostaNao(mensagem)) {
          estado.aguardando = null;
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem("Tudo bem! Qual pizza ou outro produto você gostaria de pedir?") });
        }
        estado.aguardando = null;
      }

      if (estado.aguardando?.tipo === "configurar_produto" && !pareceDuvida(mensagem)) {
        const pendente = estado.aguardando;
        let podeProcessarConfig = false;
        if (pendente.etapa === "variante") {
          podeProcessarConfig = Boolean(encontrarVariante(mensagem, pendente.variantes || []));
        } else if (pendente.etapa === "modificadores") {
          const catAtual = (pendente.categorias || [])[pendente.indiceCategoria];
          if (catAtual) {
            const achouMods = encontrarModificadores(mensagem, catAtual);
            podeProcessarConfig =
              achouMods.length > 0 ||
              respostaNao(mensagem) ||
              /^(sem|nenhum|nenhuma|nada)$/.test(texto);
          }
        }
        if (podeProcessarConfig) {
          const filaRestante = Array.isArray(pendente.filaProximosItens)
            ? [...pendente.filaProximosItens]
            : [];
          let respostaConfiguracao = await continuarConfiguracao(mensagem, estado);
          if (
            respostaConfiguracao &&
            estado.aguardando?.tipo !== "configurar_produto" &&
            filaRestante.length > 0
          ) {
            respostaConfiguracao = await processarListaDeProdutos(filaRestante, estado, env, cardapio);
          }
          if (
            respostaConfiguracao &&
            estado.aguardando?.tipo !== "configurar_produto" &&
            estado.servico &&
            estado.nome &&
            (estado.servico !== "DELIVERY" || estado.endereco) &&
            estado.telefonePedido &&
            estado.pagamento
          ) {
            estado.aguardando = null;
            const resumoPronto = avancarFluxoFinalizacao(estado);
            respostaConfiguracao = `${respostaConfiguracao.split("\n\nDeseja")[0]}\n\n${resumoPronto}`;
          }
          if (respostaConfiguracao) {
            await salvarEstado(kv, chave, estado);
            return out({ reply: formatarMensagem(respostaConfiguracao) });
          }
        }
      }

      if (estado.aguardando?.tipo === "mais_produtos") {
        if (
          respostaNao(mensagem) ||
          (estado.modoAdicaoSite && /^(pode confirmar|ja pode confirmar|pode incluir|confirma|confirmar)$/.test(texto))
        ) {
          const prox = avancarFluxoFinalizacao(estado);
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem(prox) });
        }
        if (respostaSim(mensagem)) {
          estado.aguardando = null;
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem("Certo! O que mais você gostaria de pedir?") });
        }
        estado.aguardando = null;
      }

      if (estado.aguardando?.tipo === "escolher_servico" && !pareceDuvida(mensagem)) {
        if (/^(delivery|entrega|entregar|para entrega|quero delivery)$/.test(texto)) {
          etapaErro = "consulta da taxa de entrega";
          const respServ = await iniciarServico(estado, "DELIVERY", env);
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem(respServ) });
        }
        if (/^(retirada|retirar|balcao|buscar|busca|vou buscar|retirar no balcao)$/.test(texto)) {
          const respServ = await iniciarServico(estado, "TAKEAWAY", env);
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem(respServ) });
        }
      }

      if (estado.etapa === "telefone" && !pareceDuvida(mensagem)) {
        const telefoneDigitado = normalizarTelefoneDigitado(mensagem);
        if (telefoneDigitado) {
          estado.telefonePedido = telefoneDigitado;
          const prox = avancarFluxoFinalizacao(estado);
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem(prox) });
        }
        if (/^\d[\d\s()-]{4,}$/.test(mensagem.trim())) {
          return out({
            reply: formatarMensagem("Não consegui validar esse número. Por favor, digite seu telefone com DDD (ex.: 33 99999-9999).")
          });
        }
      }

      if (
        ["servico", "nome", "endereco", "telefone", "pagamento", "confirmar"].includes(estado.etapa) &&
        !pareceDuvida(mensagem) &&
        (/\b(quero|adiciona|coloca|incluir|inclui|manda mais|mais uma|mais um|esqueci)\b/.test(texto) ||
          !(estado.itens || []).length)
      ) {
        const itensTardios = extrairMultiplosItensDoTexto(mensagem, cardapio);
        if (itensTardios.length > 0) {
          const respAdicao = await processarListaDeProdutos(itensTardios, estado, env, cardapio);
          if (
            estado.aguardando?.tipo !== "configurar_produto" &&
            estado.servico &&
            estado.nome &&
            (estado.servico !== "DELIVERY" || estado.endereco) &&
            estado.telefonePedido &&
            estado.pagamento
          ) {
            estado.aguardando = null;
            const resumoAtualizado = avancarFluxoFinalizacao(estado);
            await salvarEstado(kv, chave, estado);
            return out({ reply: formatarMensagem(`${respAdicao.split("\n\nDeseja")[0]}\n\n${resumoAtualizado}`) });
          }
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem(respAdicao) });
        }
      }

      if (estado.etapa === "nome" && !pareceDuvida(mensagem)) {
        const nomeCand = mensagem.trim();
        const parecePedidoOuComando = /\b(quero|adiciona|coloca|pizza|lanche|hamburguer|x-|coca|guarana|suco|fritas|pastel|cardapio|pix|entrega)\b/.test(texto);
        if (!parecePedidoOuComando && nomeCand.length >= 2 && nomeCand.length <= 60 && !/\d{4,}/.test(nomeCand)) {
          estado.nome = nomeCand;
          await recuperarItensDoHistoricoSeVazio(estado, env, cardapio);
          const prox = avancarFluxoFinalizacao(estado);
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem(prox) });
        }
      }

      if (estado.etapa === "endereco" && !pareceDuvida(mensagem)) {
        const pareceOutroComando = /^(adiciona|coloca|quero|tira|remove|muda)\b/.test(texto);
        if (!pareceOutroComando && mensagem.trim().length >= 8) {
          estado.endereco = mensagem.trim();
          await recuperarItensDoHistoricoSeVazio(estado, env, cardapio);
          const prox = avancarFluxoFinalizacao(estado);
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem(prox) });
        }
      }

      if (estado.etapa === "pagamento" && !pareceDuvida(mensagem)) {
        const pagEscolhido = detectarPagamento(mensagem);
        if (pagEscolhido) {
          const respPag = aplicarPagamento(estado, pagEscolhido);
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem(respPag) });
        }
      }

      if (estado.aguardando?.tipo === "perguntar_troco" && !pareceDuvida(mensagem)) {
        if (respostaNao(mensagem) || /nao precisa|sem troco|certinho|trocado/.test(texto)) {
          estado.precisaTroco = false;
          estado.valorPagoDinheiro = null;
          estado.valorTroco = null;
          estado.aguardando = null;
          estado.etapa = "confirmar";
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem(resumoPedido(estado)) });
        }
        if (respostaSim(mensagem) || /\bsim\b/.test(texto) || /\d/.test(texto)) {
          const valor = extrairValorDinheiro(mensagem);
          if (valor === null) {
            estado.aguardando = { tipo: "informar_valor_troco" };
            await salvarEstado(kv, chave, estado);
            return out({ reply: formatarMensagem("Para qual valor você vai precisar de troco?") });
          }
          const total = totalPedido(estado);
          if (valor < total) {
            return out({
              reply: formatarMensagem(`O valor informado é menor que o total (${dinheiro(total)}). Para qual valor maior será o pagamento?`)
            });
          }
          estado.precisaTroco = true;
          estado.valorPagoDinheiro = valor;
          estado.valorTroco = Math.round((valor - total) * 100) / 100;
          estado.aguardando = null;
          estado.etapa = "confirmar";
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem(resumoPedido(estado)) });
        }
      }

      if (estado.aguardando?.tipo === "informar_valor_troco" && !pareceDuvida(mensagem)) {
        const valor = extrairValorDinheiro(mensagem);
        const total = totalPedido(estado);
        if (valor !== null) {
          if (valor < total) {
            return out({
              reply: formatarMensagem(`O valor informado é menor que o total (${dinheiro(total)}). Informe um valor maior, por favor.`)
            });
          }
          estado.precisaTroco = true;
          estado.valorPagoDinheiro = valor;
          estado.valorTroco = Math.round((valor - total) * 100) / 100;
          estado.aguardando = null;
          estado.etapa = "confirmar";
          await salvarEstado(kv, chave, estado);
          return out({ reply: formatarMensagem(resumoPedido(estado)) });
        }
      }

      /* 15. CONFIRMAÇÃO FINAL */
      if (estado.etapa === "confirmar" && !estado.aguardando && confirmouPedido(mensagem)) {
        etapaErro = "envio do pedido para OlaClick";
        const respostaFinal = await finalizarPedido(estado, env, kv, chave);
        await salvarEstado(kv, chave, estado);
        return out({ reply: formatarMensagem(respostaFinal) });
      }

      /* 16. IA CONVERSACIONAL LIVRE COM PREÇOS 100% REAIS E TUDO ATIVO NO SITE */
      etapaErro = "consulta Gemini";
      const perguntaAntes = perguntaPendente(estado);
      const siteVivo = await obterDadosAtivosDoSite();
      let taxaConsultada = estado.taxaEntrega;
      if (taxaConsultada === null && /entrega|taxa|frete/.test(texto)) {
        try {
          taxaConsultada = await obterTaxaEntrega(env);
        } catch {
          taxaConsultada = siteVivo?.taxaEntregaSite ?? 3.0;
        }
      }

      let resultado;
      try {
        resultado = await consultarGemini(mensagem, estado, env, cardapio, taxaConsultada, siteVivo);
      } catch (erroIA) {
        console.error("ERRO GEMINI (USANDO FALLBACK SEGURO):", String(erroIA?.message || erroIA));
        resultado = interpretarSemIA(mensagem, estado, cardapio, taxaConsultada, siteVivo);
      }

      etapaErro = "interpretação da mensagem";
      let resposta = "";
      const acao = String(resultado.acao || "conversar").toLowerCase();

      if (acao === "cancelar") {
        if (estado.modoAdicaoSite && estado.pedidoSite?.recebido) {
          estado.itens = [];
          estado.modoAdicaoSite = false;
          estado.aguardando = null;
          estado.etapa = "conversa";
          resposta = "Tudo bem, cancelei a adição de novos itens! Seu pedido original feito pelo site permanece confirmado normalmente. 🧡";
        } else {
          estado = novoEstado(identificador);
          estado.inicioEnviado = true;
          resposta = "Tudo bem, cancelei o pedido em andamento. Quando quiser, podemos começar novamente!";
        }
      } else if (acao === "site") {
        resposta = `Você também pode fazer seu pedido pelo nosso site:\n${SITE_URL}`;
      } else if (acao === "adicionar_produto") {
        const listaParaAdicionar = [];
        if (Array.isArray(resultado.itens) && resultado.itens.length > 0) {
          for (const it of resultado.itens) {
            if (it?.produto) listaParaAdicionar.push(it);
          }
        }
        if (!listaParaAdicionar.length && resultado.produto) {
          const separados = extrairMultiplosItensDoTexto(
            `${resultado.quantidade && Number(resultado.quantidade) > 1 ? resultado.quantidade + "x " : ""}${resultado.produto} ${resultado.variante || ""}`,
            cardapio
          );
          if (separados.length > 1) {
            listaParaAdicionar.push(...separados);
          } else {
            listaParaAdicionar.push({
              produto: resultado.produto,
              sabor2: resultado.sabor2,
              variante: resultado.variante,
              quantidade: resultado.quantidade,
              observacao: resultado.observacao
            });
          }
        }
        if (!listaParaAdicionar.length) {
          listaParaAdicionar.push(...extrairMultiplosItensDoTexto(mensagem, cardapio));
        }

        if (resultado.nome && !estado.nome) estado.nome = String(resultado.nome).trim();
        if (resultado.endereco && !estado.endereco) estado.endereco = String(resultado.endereco).trim();
        if (resultado.pagamento && !estado.pagamento) {
          const pDet = detectarPagamento(String(resultado.pagamento));
          if (pDet) estado.pagamento = pDet;
        }
        const servInline = String(resultado.servico || "").toUpperCase();
        if ((servInline === "DELIVERY" || servInline === "TAKEAWAY") && !estado.servico) {
          estado.servico = servInline;
          if (servInline === "DELIVERY" && !estado.taxaPendente && estado.taxaEntrega === null) {
            try {
              estado.taxaEntrega = await obterTaxaEntrega(env);
            } catch {}
          } else if (servInline === "TAKEAWAY") {
            estado.taxaEntrega = 0;
          }
        }

        resposta = await processarListaDeProdutos(listaParaAdicionar, estado, env, cardapio);
      } else if (acao === "remover_produto") {
        const alvo = normalizarBusca(resultado.produto || mensagem);
        const idx = estado.itens.findIndex(i => {
          const n = normalizarBusca(i.nome);
          return alvo && (n.includes(alvo) || alvo.includes(n));
        });
        if (idx >= 0) {
          const removido = estado.itens.splice(idx, 1)[0];
          resposta = `Pronto, removi *${removido.nome}* do pedido.` +
            (estado.itens.length ? "\n\n" + avancarFluxoFinalizacao(estado) : "\n\nSeu carrinho ficou vazio. O que gostaria de pedir?");
          if (!estado.itens.length) {
            estado.etapa = "conversa";
            estado.aguardando = null;
          }
        } else {
          resposta = String(resultado.texto || "").trim() || "Qual item você gostaria de remover do pedido?";
        }
      } else if (acao === "observacao_pedido") {
        const obsTexto = String(resultado.observacao || mensagem).trim();
        if (obsTexto) {
          estado.observacoes ||= [];
          estado.observacoes.push(obsTexto.slice(0, 200));
        }
        const baseTexto = String(resultado.texto || "").trim() || `Anotei sua observação: *"${obsTexto}"*!`;
        resposta = perguntaAntes ? `${baseTexto}\n\n${perguntaAntes}` : baseTexto;
      } else if (acao === "informar_servico") {
        const itensNaFrase = extrairMultiplosItensDoTexto(mensagem, cardapio);
        if (itensNaFrase.length > 0 && estado.aguardando?.tipo !== "configurar_produto") {
          await processarListaDeProdutos(itensNaFrase, estado, env, cardapio);
        }
        await recuperarItensDoHistoricoSeVazio(estado, env, cardapio);

        const servico = String(resultado.servico || "").toUpperCase();
        if (servico === "DELIVERY" || servico === "TAKEAWAY") {
          if (resultado.endereco && servico === "DELIVERY" && !estado.endereco) {
            estado.endereco = String(resultado.endereco).trim();
          }
          etapaErro = "consulta da taxa de entrega";
          resposta = await iniciarServico(estado, servico, env);
        } else {
          resposta = "Você prefere receber por *delivery* ou retirar no balcão?";
        }
      } else if (acao === "informar_nome") {
        await recuperarItensDoHistoricoSeVazio(estado, env, cardapio);
        const nome = String(resultado.nome || mensagem).trim();
        if (!nome) {
          resposta = "Pode me informar seu nome, por favor?";
        } else {
          estado.nome = nome;
          resposta = avancarFluxoFinalizacao(estado);
        }
      } else if (acao === "informar_endereco") {
        await recuperarItensDoHistoricoSeVazio(estado, env, cardapio);
        estado.endereco = String(resultado.endereco || mensagem).trim();
        resposta = avancarFluxoFinalizacao(estado);
      } else if (acao === "informar_pagamento") {
        await recuperarItensDoHistoricoSeVazio(estado, env, cardapio);
        const pagamento = detectarPagamento(String(resultado.pagamento || mensagem));
        if (!pagamento) {
          resposta = "As formas de pagamento disponíveis são *Pix*, *dinheiro* ou *cartão*. Qual prefere?";
        } else if (!estado.modoAdicaoSite && !estado.telefonePedido) {
          estado.pagamento = pagamento;
          resposta = avancarFluxoFinalizacao(estado);
        } else {
          resposta = aplicarPagamento(estado, pagamento);
        }
      } else if (acao === "reclamacao") {
        estado.aguardando = { tipo: "detalhe_reclamacao" };
        resposta = String(resultado.texto || "").trim() || respostaReclamacaoInicio();
      } else if (acao === "confirmar" && resultado.confirmacao === true) {
        await recuperarItensDoHistoricoSeVazio(estado, env, cardapio);
        etapaErro = "envio do pedido para OlaClick";
        resposta = await finalizarPedido(estado, env, kv, chave);
      } else {
        const textoLivre = String(resultado.texto || "").trim() || "Como posso ajudar com seu pedido?";
        const parecePedidoDireto =
          !ehPerguntaSobreCardapio(mensagem) &&
          (/\b(quero|me ve|me manda|manda um|manda uma|adiciona|coloca|vou querer|separa)\b/.test(texto) ||
            /\b(adicionei|anotei|inclui|registrado no seu pedido)\b/.test(limpar(textoLivre)));

        if (parecePedidoDireto) {
          const itensResgatados = extrairMultiplosItensDoTexto(mensagem, cardapio);
          if (itensResgatados.length > 0) {
            resposta = await processarListaDeProdutos(itensResgatados, estado, env, cardapio);
          }
        }

        if (!resposta) {
          const perguntaAtual = perguntaPendente(estado);
          if (perguntaAtual && !limpar(textoLivre).includes(limpar(perguntaAtual).slice(0, 22))) {
            resposta = `${textoLivre}\n\n${perguntaAtual}`;
          } else {
            resposta = textoLivre;
          }
        }
      }

      etapaErro = "gravação do histórico";
      await salvarEstado(kv, chave, estado);
      return out({ reply: formatarMensagem(resposta) });
    } catch (erro) {
      const erroReal = String(erro?.message || erro || "Erro desconhecido");
      console.error("ERRO KIDELICIA:", etapaErro, erroReal);
      return out({
        reply: formatarMensagem(
          `Olá! Como posso ajudar no seu pedido hoje? Você pode pedir para ver o *cardápio*, *pizzas*, *lanches*, *porções* ou *bebidas*, ou acessar nosso site:\n${SITE_URL}`
        )
      });
    }
}

export default {
  async fetch(request, env, ctx) {
    const inicioMs = Date.now();
    const telemetriaOut = {};
    const response = await atenderRequisicaoInterna(request, env, telemetriaOut);

    if (request.method.toUpperCase() === "POST" && telemetriaOut.identificador && !telemetriaOut.ignorarLog) {
      const tarefa = (async () => {
        try {
          const clone = response.clone();
          const jsonResp = await clone.json();
          const ehEquipe = telemetriaOut.tipo === "equipe";
          const ehSilencioso = Boolean(telemetriaOut.silencioso || jsonResp?.silent);

          const estadoFinal = telemetriaOut.kv
            ? await lerEstado(telemetriaOut.kv, telemetriaOut.chave)
            : null;
          const rem = extrairRemetenteParaPainel(
            telemetriaOut.body,
            telemetriaOut.identificador,
            estadoFinal
          );

          // 🔔 APITA NO CELULAR: reclamação ou entrega na roça
          if (!ehEquipe && estadoFinal) {
            try {
              const alertas = detectarAlertasConversa(telemetriaOut.estadoAntes, estadoFinal, {
                nome: rem.remetenteNome || estadoFinal.nome || "",
                telefone: rem.remetenteTelefone || estadoFinal.telefonePedido || "",
                mensagem: telemetriaOut.mensagemCliente || ""
              });
              if (alertas.length) {
                const envio = await enviarAlertasCelular(alertas, configAlertasWorker(env));
                await registrarAlertasKV(telemetriaOut.kv, envio.resultados, {
                  nome: rem.remetenteNome || "",
                  identificador: telemetriaOut.identificador
                });
              }
            } catch {}
          }

          if (!jsonResp?.reply && !ehEquipe && !ehSilencioso) return;
          const replyStr = String(jsonResp?.reply || "");
          const eventoSite =
            telemetriaOut.eventoSite ||
            (replyStr.includes("Identificamos o seu pedido feito pelo site")
              ? "identificado"
              : replyStr.includes("Inclusão confirmada com sucesso no seu pedido do site")
                ? "adicao_confirmada"
                : null);

          const dayKey = chaveDataHojeSP();
          const payloadExec = {
            workerMsgId: `${dayKey}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            tipo: ehEquipe ? "equipe" : "robo",
            atendente: telemetriaOut.atendente || "",
            silencioso: ehSilencioso,
            acaoExecutada: telemetriaOut.acaoExecutada || undefined,
            identificador: telemetriaOut.identificador,
            remetenteNome: rem.remetenteNome,
            remetenteTelefone: rem.remetenteTelefone,
            mensagemCliente: telemetriaOut.mensagemCliente,
            reply: replyStr,
            estadoDescricao: descreverEstadoRoboWorker(estadoFinal),
            tempoRespostaMs: Math.max(1, Date.now() - inicioMs),
            estado: estadoFinal || {},
            eventoSite
          };
          await gravarHistoricoNoKV(telemetriaOut.kv, payloadExec);
          await reportarExecucaoAoPainel(env, payloadExec);
        } catch {}
      })();

      if (ctx?.waitUntil) ctx.waitUntil(tarefa);
      else tarefa.catch(() => {});
    }

    return response;
  },

  /* CRON AUTOMÁTICO OPCIONAL (Cloudflare Triggers -> Cron ex.: a cada 5 min) */
  async scheduled(_event, env, ctx) {
    const tarefa = (async () => {
      const baseUrl = String(env?.PAINEL_URL || PAINEL_URL || "").replace(/\/+$/, "");
      if (!baseUrl || !env?.OLA_CLICK_TOKEN) return;
      try {
        const lista = await ola("GET", "/orders?sort=-created_at&per_page=50", env);
        const arr = Array.isArray(lista) ? lista : (Array.isArray(lista?.data) ? lista.data : []);
        if (arr.length) {
          await fetch(`${baseUrl}/api/worker-telemetry`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ olaOrders: arr }),
            signal: AbortSignal.timeout(5000)
          });
        }
      } catch {}
    })();
    if (ctx?.waitUntil) ctx.waitUntil(tarefa);
    else await tarefa;
  }
};
