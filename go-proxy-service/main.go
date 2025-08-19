package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"net/url"
	"os"
	"strings"
	"sync"

	"golang.org/x/crypto/ssh"
)

// ServiceConfig определяет конфигурацию отдельного сервиса на удаленном сервере.
type ServiceConfig struct {
	Name            string `json:"name"`
	RemotePort      int    `json:"remote_port"`
	LocalTunnelPort int    `json:"local_tunnel_port,omitempty"`
}

// ServerConfig определяет полную конфигурацию для подключения к серверу.
type ServerConfig struct {
	ID       string          `json:"id"`
	Name     string          `json:"name"`
	Host     string          `json:"host"`
	Port     int             `json:"port"`
	User     string          `json:"user"`
	Password string          `json:"password,omitempty"`
	Services []ServiceConfig `json:"services"`
}

var (
	serverConfigs map[string]ServerConfig
	activeTunnels = make(map[string]bool)
	tunnelsMutex  = &sync.Mutex{}
)

func init() {
	filePath := "ssh_config.json"
	data, err := os.ReadFile(filePath)
	if err != nil {
		log.Fatalf("Ошибка при чтении файла конфигурации %s: %v", filePath, err)
	}

	var configs []ServerConfig
	err = json.Unmarshal(data, &configs)
	if err != nil {
		log.Fatalf("Ошибка при разборе JSON из файла %s: %v", filePath, err)
	}

	serverConfigs = make(map[string]ServerConfig)
	for _, cfg := range configs {
		if cfg.ID == "" {
			log.Fatalf("ERROR: Каждый сервер в конфигурации должен иметь уникальный 'id'. Сервер: %s", cfg.Name)
		}
		if _, exists := serverConfigs[cfg.ID]; exists {
			log.Fatalf("ERROR: Обнаружен повторяющийся 'id' в конфигурации SSH: %s", cfg.ID)
		}
		if len(cfg.Services) == 0 {
			log.Printf("WARNING: для сервера с ID '%s' не определено ни одного сервиса.", cfg.ID)
		}
		serverConfigs[cfg.ID] = cfg
	}

	if len(serverConfigs) == 0 {
		log.Fatal("В файле ssh_config.json не найдено ни одной конфигурации сервера")
	}

	log.Printf("Загружено %d конфигураций серверов", len(serverConfigs))
}

func universalAPIProxy(w http.ResponseWriter, r *http.Request) {
	var serverID, serviceName, apiPath string

	path := r.URL.Path
	pathParts := strings.Split(strings.Trim(path, "/"), "/")

	// Попытка определить контекст из URL
	if len(pathParts) >= 3 && pathParts[0] == "api" {
		serverID = pathParts[1]
		serviceName = pathParts[2]
		apiPath = "/" + strings.Join(pathParts[3:], "/")
	}

	// Если из URL не получилось, пытаемся определить из заголовка Referer (для Swagger UI и подобных)
	if serverID == "" {
		refererHeader := r.Header.Get("Referer")
		if refererHeader != "" {
			refererURL, err := url.Parse(refererHeader)
			if err == nil {
				refererPathParts := strings.Split(strings.Trim(refererURL.Path, "/"), "/")
				if len(refererPathParts) >= 3 && refererPathParts[0] == "api" {
					serverID = refererPathParts[1]
					serviceName = refererPathParts[2]
					apiPath = path
					log.Printf("Контекст (ID сервера: %s, Сервис: %s) определен из заголовка Referer: %s", serverID, serviceName, refererHeader)
				}
			}
		}
	}

	// Если контекст так и не определен, возвращаем ошибку
	if serverID == "" {
		msg := "Не удалось определить целевой сервер. Используйте путь /api/{server_id}/{service_name}/... или убедитесь, что заголовок Referer корректен для данного запроса."
		http.Error(w, msg, http.StatusBadRequest)
		return
	}

	// Находим конфигурацию сервера и сервиса
	serverCfg, ok := serverConfigs[serverID]
	if !ok {
		http.Error(w, fmt.Sprintf("Сервер с ID '%s' не найден в конфигурации", serverID), http.StatusNotFound)
		return
	}
	var serviceCfg *ServiceConfig
	for i := range serverCfg.Services {
		if serverCfg.Services[i].Name == serviceName {
			serviceCfg = &serverCfg.Services[i]
			break
		}
	}
	if serviceCfg == nil {
		http.Error(w, fmt.Sprintf("Сервис '%s' не найден для сервера с ID '%s'", serviceName, serverID), http.StatusNotFound)
		return
	}

	// Определяем хост и порт назначения (туннель или прямое соединение)
	var targetHost string
	var targetPort int
	if serviceCfg.LocalTunnelPort > 0 {
		log.Printf("Запрос для '%s' -> сервис '%s'. Требуется SSH-туннель.", serverCfg.ID, serviceCfg.Name)
		ensureTunnel(serverCfg, *serviceCfg)
		targetHost = "localhost"
		targetPort = serviceCfg.LocalTunnelPort
	} else {
		log.Printf("Запрос для '%s' -> сервис '%s'. Прямое соединение.", serverCfg.ID, serviceCfg.Name)
		targetHost = serverCfg.Host
		targetPort = serviceCfg.RemotePort
	}

	// 6. Формируем целевой URL и передаем на проксирование
	target, err := url.Parse(fmt.Sprintf("http://%s:%d", targetHost, targetPort))
	if err != nil {
		log.Printf("Не удалось создать URL для %s:%d: %v", targetHost, targetPort, err)
		http.Error(w, "Внутренняя ошибка сервера", http.StatusInternalServerError)
		return
	}
	target.Path = apiPath
	target.RawQuery = r.URL.RawQuery

	proxyRequest(w, r, target)
}

func proxyRequest(w http.ResponseWriter, r *http.Request, targetURL *url.URL) {
	log.Printf("Проксирование %s %s -> %s", r.Method, r.URL.Path, targetURL.String())

	requestBody, err := io.ReadAll(r.Body)
	if err != nil {
		http.Error(w, "Ошибка чтения тела запроса", http.StatusInternalServerError)
		return
	}
	defer r.Body.Close()

	// Создаем новый запрос с тем же методом, URL и телом
	req, err := http.NewRequest(r.Method, targetURL.String(), bytes.NewReader(requestBody))
	if err != nil {
		log.Printf("Ошибка создания прокси-запроса: %v", err)
		http.Error(w, "Внутренняя ошибка сервера", http.StatusInternalServerError)
		return
	}

	// Копируем все заголовки
	req.Header = r.Header

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		log.Printf("Ошибка при выполнении прокси-запроса к %s: %v", targetURL, err)
		http.Error(w, fmt.Sprintf("Ошибка связи с целевым сервисом: %v", err), http.StatusServiceUnavailable)
		return
	}
	defer resp.Body.Close()

	// Копируем заголовки и тело ответа
	for name, values := range resp.Header {
		w.Header()[name] = values
	}
	w.WriteHeader(resp.StatusCode)
	io.Copy(w, resp.Body)
}

func ensureTunnel(serverCfg ServerConfig, serviceCfg ServiceConfig) {
	tunnelID := fmt.Sprintf("%s-%s", serverCfg.ID, serviceCfg.Name)

	tunnelsMutex.Lock()
	defer tunnelsMutex.Unlock()

	if !activeTunnels[tunnelID] {
		log.Printf("Туннель для '%s' не активен. Запускаю...", tunnelID)
		go startSSHTunnel(serverCfg, serviceCfg, tunnelID)
		activeTunnels[tunnelID] = true
	}
}

func startSSHTunnel(serverCfg ServerConfig, serviceCfg ServiceConfig, tunnelID string) {
	cleanup := func() {
		tunnelsMutex.Lock()
		delete(activeTunnels, tunnelID)
		tunnelsMutex.Unlock()
		log.Printf("Туннель '%s' остановлен и удален из активных.", tunnelID)
	}

	sshConfig := &ssh.ClientConfig{
		User: serverCfg.User,
		Auth: []ssh.AuthMethod{
			ssh.Password(serverCfg.Password),
		},
		HostKeyCallback: ssh.InsecureIgnoreHostKey(),
	}

	sshServerAddr := fmt.Sprintf("%s:%d", serverCfg.Host, serverCfg.Port)
	localEndpoint := fmt.Sprintf("localhost:%d", serviceCfg.LocalTunnelPort)
	remoteEndpoint := fmt.Sprintf("localhost:%d", serviceCfg.RemotePort)

	localListener, err := net.Listen("tcp", localEndpoint)
	if err != nil {
		log.Printf("FATAL: Не удалось запустить локальный TCP-листенер для туннеля '%s' на %s: %v", tunnelID, localEndpoint, err)
		cleanup()
		return
	}
	defer localListener.Close()
	log.Printf("SSH-туннель для '%s' слушает на %s, перенаправляя на удаленный порт %d", tunnelID, localEndpoint, serviceCfg.RemotePort)

	for {
		localConn, err := localListener.Accept()
		if err != nil {
			log.Printf("Ошибка принятия локального соединения для туннеля '%s': %v. Туннель будет остановлен.", tunnelID, err)
			cleanup()
			return
		}
		go forwardConnection(localConn, sshServerAddr, remoteEndpoint, sshConfig, tunnelID)
	}
}

func forwardConnection(localConn net.Conn, sshServerAddr, remoteEndpoint string, sshConfig *ssh.ClientConfig, tunnelID string) {
	defer localConn.Close()

	sshClient, err := ssh.Dial("tcp", sshServerAddr, sshConfig)
	if err != nil {
		log.Printf("Не удалось установить SSH-соединение для туннеля '%s': %v", tunnelID, err)
		return
	}
	defer sshClient.Close()

	remoteConn, err := sshClient.Dial("tcp", remoteEndpoint)
	if err != nil {
		log.Printf("Не удалось установить удаленное соединение через туннель '%s' к %s: %v", tunnelID, remoteEndpoint, err)
		return
	}
	defer remoteConn.Close()

	go io.Copy(remoteConn, localConn)
	io.Copy(localConn, remoteConn)
}

func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "POST, GET, OPTIONS, PUT, DELETE")
		w.Header().Set("Access-Control-Allow-Headers", "Accept, Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, Referer")

		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func main() {
	handler := corsMiddleware(http.HandlerFunc(universalAPIProxy))
	http.Handle("/", handler)

	port := os.Getenv("PORT")
	if port == "" {
		port = "3002"
	}
	addr := ":" + port
	log.Printf("Универсальный прокси-сервис запущен на http://localhost%s", addr)
	log.Println("Формат запросов: http://localhost:3002/api/{server_id}/{service_name}/<путь_к_методу_api>")
	log.Fatal(http.ListenAndServe(addr, nil))
}