FROM golang:1.23.5-alpine

RUN go install github.com/cosmtrek/air@v1.51.0

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY . .

EXPOSE 3002

CMD ["air"]