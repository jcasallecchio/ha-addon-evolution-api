#!/usr/bin/env bash
set -euo pipefail
trap 'status=$?; if (( status )); then docker logs evolution-upgrade 2>&1 | tail -n 100 || true; fi' EXIT
: "${DB_CONTAINER:?}" "${RUNNER_TEMP:?}" "${API_KEY:?}"
data="$RUNNER_TEMP/evolution-upgrade"
mkdir -p "$data"
# The database and all fixtures belong exclusively to this CI service.
docker exec "$DB_CONTAINER" mariadb -uroot -psynthetic-root-password -e "CREATE DATABASE evolution_upgrade; GRANT ALL ON evolution_upgrade.* TO 'evolution_user'@'%';"
python - "$data/options.json" <<'PY'
import json,os,sys
options={'api_key':os.environ['API_KEY'],'server_url':'http://127.0.0.1:8080','database_provider':'mysql','database_host':'host.docker.internal','database_port':3306,'database_name':'evolution_upgrade','database_user':'evolution_user','database_password':'synthetic-db-password','cache_mode':'local','redis_uri':'','cors_origins':'http://localhost:8123','save_instances':True,'save_messages':True,'save_message_updates':True,'save_contacts':True,'save_chats':True,'save_historic':True,'timezone':'UTC'}
open(sys.argv[1],'w').write(json.dumps(options))
PY
start_container() {
  docker run -d --name evolution-upgrade -p 8080:8080 --add-host=host.docker.internal:host-gateway -v "$data:/data" "$1" >/dev/null
  for attempt in $(seq 1 120); do
    if curl -fsS -H "apikey: $API_KEY" http://127.0.0.1:8080/instance/fetchInstances >/dev/null; then return; fi
    if [ "$(docker inspect -f '{{.State.Running}}' evolution-upgrade)" != true ]; then docker logs evolution-upgrade; return 1; fi
    sleep 2
  done
  return 1
}
stop_container() { docker stop --timeout 20 evolution-upgrade >/dev/null; docker rm evolution-upgrade >/dev/null; }
start_container ghcr.io/jcasallecchio/ha-addon-evolution-api-amd64:0.1.5
docker exec evolution-upgrade sh -c 'mkdir -p /data/instances/fixture; echo synthetic-key-marker > /data/instances/fixture/key-marker'
stop_container
docker exec -i "$DB_CONTAINER" mariadb -uroot -psynthetic-root-password evolution_upgrade <<'SQL'
INSERT INTO Instance (id,name,connectionStatus,clientName,integration) VALUES ('fixture','fixture','close','home_assistant_evolution_api','WHATSAPP-BAILEYS');
INSERT INTO Session (id,sessionId,creds) VALUES ('fixture-session','fixture','synthetic-credential-marker');
INSERT INTO Chat (id,instanceId,remoteJid,name,archived,archiveSource,archiveObservedAt) VALUES ('fixture-chat','fixture','fixture@s.whatsapp.net','Fixture',1,'app-state',NOW());
INSERT INTO Contact (id,instanceId,remoteJid,pushName) VALUES ('fixture-contact','fixture','fixture@s.whatsapp.net','Fixture');
INSERT INTO Message (id,instanceId,`key`,messageType,message,source,messageTimestamp) VALUES ('fixture-message','fixture','{"id":"fixture","remoteJid":"fixture@s.whatsapp.net"}','conversation','{"conversation":"synthetic"}','web',1);
SQL
start_container evolution-ha:ci
docker exec evolution-upgrade sh -c 'test "$(cat /data/instances/fixture/key-marker)" = synthetic-key-marker'
python - <<'PY'
import json,os,urllib.request
req=urllib.request.Request('http://127.0.0.1:8080/chat/findChats/fixture',data=b'{}',headers={'Content-Type':'application/json','apikey':os.environ['API_KEY']})
with urllib.request.urlopen(req) as response: rows=json.load(response)
assert len(rows)==1 and rows[0]['archived'] is True and rows[0]['archiveSource']=='app-state' and rows[0]['archiveObservedAt']
print('Upgrade: findChats archive fields preserved')
PY
stop_container
start_container evolution-ha:ci
stop_container
test "$(docker exec "$DB_CONTAINER" mariadb -uroot -psynthetic-root-password -N -B evolution_upgrade -e "SELECT CONCAT((SELECT COUNT(*) FROM Instance WHERE id='fixture'),(SELECT COUNT(*) FROM Session WHERE creds='synthetic-credential-marker'),(SELECT COUNT(*) FROM Contact WHERE id='fixture-contact'),(SELECT COUNT(*) FROM Message WHERE id='fixture-message'))" 2>/dev/null)" = 1111
echo 'Upgrade: synthetic instance, credentials, contact, message and key file preserved'
