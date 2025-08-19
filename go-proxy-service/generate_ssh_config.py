import json
import os

# Путь к исходному файлу конфигурации
path = os.path.join(os.getcwd(), 'go-proxy-service', 'ssh_config.json') 
# Путь к новому файлу конфигурации
new_path = os.path.join(os.getcwd(), 'ssh_config.json')

with open(path, 'r', encoding='utf-8') as f:
    data = json.load(f)

# Начальный порт для туннелей
local_port_counter = 4443
result = []

# Трансформация старого формата в новый
for server_info in data:    
    services = []
    if 'iemk_remote_port' in server_info:
        services.append({
            "name": "iemk",
            "remote_port": server_info.pop('iemk_remote_port')
        })
    if 'vista3_remote_port' in server_info:
        services.append({
            "name": "vista3",
            "remote_port": server_info.pop('vista3_remote_port')
        })
    
    # Удаляем старые поля, если они есть
    server_info.pop('local_tunnel_port', None)
    
    server_info['services'] = services
    result.append(server_info)


# Назначаем порты для туннелей
final_result = []
for server_info in result:
    host = server_info.get('host') or ''
    # Проверяем, нужен ли туннель для этого хоста
    if '192' in host or '172.16' in host:
        for service in server_info['services']:
            # Назначаем каждому сервису свой локальный порт
            service['local_tunnel_port'] = local_port_counter
            # Вывод можно удобно скопировать и вставить в docker-compose.yaml
            print(f"- '{local_port_counter}:{local_port_counter}'  # {server_info['id']:<15} - {service['name']}")
            local_port_counter += 1
            
    final_result.append(server_info)


with open(new_path, 'w', encoding='utf-8') as f:
    json.dump(final_result, f, indent=2, ensure_ascii=False)

print(f"\nНовый конфиг создан по пути: {new_path}")