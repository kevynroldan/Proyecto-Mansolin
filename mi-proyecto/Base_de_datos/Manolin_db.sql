-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: 127.0.0.1    Database: mansys_ordenes_de_trabajo
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `cliente`
--

DROP TABLE IF EXISTS `cliente`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cliente` (
  `idcliente` int(11) NOT NULL AUTO_INCREMENT,
  `nombres` varchar(150) DEFAULT NULL,
  `apellidos` varchar(150) DEFAULT NULL,
  `direccion` varchar(150) DEFAULT NULL,
  `telefono` int(11) DEFAULT NULL,
  `correo` varchar(150) DEFAULT NULL,
  `doc_cliente` int(11) NOT NULL,
  PRIMARY KEY (`idcliente`),
  UNIQUE KEY `doc_cliente_UNIQUE` (`doc_cliente`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cliente`
--

LOCK TABLES `cliente` WRITE;
/*!40000 ALTER TABLE `cliente` DISABLE KEYS */;
/*!40000 ALTER TABLE `cliente` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cotizacion`
--

DROP TABLE IF EXISTS `cotizacion`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cotizacion` (
  `idcotizacion` int(11) NOT NULL AUTO_INCREMENT,
  `cotizacion` int(11) DEFAULT NULL,
  `fecha` varchar(150) DEFAULT NULL,
  `subtotal` float DEFAULT NULL,
  `abono` float DEFAULT NULL,
  `total` float DEFAULT NULL,
  `usuario_idusuario` int(11) NOT NULL,
  `orden_de_trabajo_idorden_de_trabajo` int(11) NOT NULL,
  PRIMARY KEY (`idcotizacion`),
  UNIQUE KEY `cotizacion_UNIQUE` (`cotizacion`),
  KEY `fk_cotizacion_usuario1_idx` (`usuario_idusuario`),
  KEY `fk_cotizacion_orden_de_trabajo1_idx` (`orden_de_trabajo_idorden_de_trabajo`),
  CONSTRAINT `fk_cotizacion_orden_de_trabajo1` FOREIGN KEY (`orden_de_trabajo_idorden_de_trabajo`) REFERENCES `orden_de_trabajo` (`idorden_de_trabajo`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_cotizacion_usuario1` FOREIGN KEY (`usuario_idusuario`) REFERENCES `usuario` (`idusuario`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cotizacion`
--

LOCK TABLES `cotizacion` WRITE;
/*!40000 ALTER TABLE `cotizacion` DISABLE KEYS */;
/*!40000 ALTER TABLE `cotizacion` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cuenta_cobro`
--

DROP TABLE IF EXISTS `cuenta_cobro`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cuenta_cobro` (
  `idcuenta_cobro` int(11) NOT NULL AUTO_INCREMENT,
  `cuenta_cobro` int(11) DEFAULT NULL,
  `fecha` varchar(150) DEFAULT NULL,
  `subtotal` float DEFAULT NULL,
  `abono` float DEFAULT NULL,
  `total` float DEFAULT NULL,
  PRIMARY KEY (`idcuenta_cobro`),
  UNIQUE KEY `cuenta_cobro_UNIQUE` (`cuenta_cobro`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cuenta_cobro`
--

LOCK TABLES `cuenta_cobro` WRITE;
/*!40000 ALTER TABLE `cuenta_cobro` DISABLE KEYS */;
/*!40000 ALTER TABLE `cuenta_cobro` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `detalle_transaccion`
--

DROP TABLE IF EXISTS `detalle_transaccion`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `detalle_transaccion` (
  `iddetalle_transaccion` int(11) NOT NULL AUTO_INCREMENT,
  `transacion` varchar(150) DEFAULT NULL,
  `cantidad` float DEFAULT NULL,
  `descripcion` varchar(150) DEFAULT NULL,
  `valor_unitario` float DEFAULT NULL,
  `valor_total` float DEFAULT NULL,
  `factura_idfactura` int(11) NOT NULL,
  `cuenta_cobro_idcuenta_cobro` int(11) NOT NULL,
  `cotizacion_idcotizacion` int(11) NOT NULL,
  `orden_de_trabajo_idorden_de_trabajo` int(11) NOT NULL,
  PRIMARY KEY (`iddetalle_transaccion`),
  KEY `fk_detalle_transaccion_factura1_idx` (`factura_idfactura`),
  KEY `fk_detalle_transaccion_cuenta_cobro1_idx` (`cuenta_cobro_idcuenta_cobro`),
  KEY `fk_detalle_transaccion_cotizacion1_idx` (`cotizacion_idcotizacion`),
  KEY `fk_detalle_transaccion_orden_de_trabajo1_idx` (`orden_de_trabajo_idorden_de_trabajo`),
  CONSTRAINT `fk_detalle_transaccion_cotizacion1` FOREIGN KEY (`cotizacion_idcotizacion`) REFERENCES `cotizacion` (`idcotizacion`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_detalle_transaccion_cuenta_cobro1` FOREIGN KEY (`cuenta_cobro_idcuenta_cobro`) REFERENCES `cuenta_cobro` (`idcuenta_cobro`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_detalle_transaccion_factura1` FOREIGN KEY (`factura_idfactura`) REFERENCES `factura` (`idfactura`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_detalle_transaccion_orden_de_trabajo1` FOREIGN KEY (`orden_de_trabajo_idorden_de_trabajo`) REFERENCES `orden_de_trabajo` (`idorden_de_trabajo`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `detalle_transaccion`
--

LOCK TABLES `detalle_transaccion` WRITE;
/*!40000 ALTER TABLE `detalle_transaccion` DISABLE KEYS */;
/*!40000 ALTER TABLE `detalle_transaccion` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `empresa`
--

DROP TABLE IF EXISTS `empresa`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `empresa` (
  `idempresa` int(11) NOT NULL AUTO_INCREMENT,
  `nit_empresa` int(11) NOT NULL,
  `nombre_empresa` varchar(150) NOT NULL,
  `direccion` varchar(150) DEFAULT NULL,
  `telefono` int(11) DEFAULT NULL,
  PRIMARY KEY (`idempresa`),
  UNIQUE KEY `nit_empresa_UNIQUE` (`nit_empresa`),
  UNIQUE KEY `nombre_empresa_UNIQUE` (`nombre_empresa`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `empresa`
--

LOCK TABLES `empresa` WRITE;
/*!40000 ALTER TABLE `empresa` DISABLE KEYS */;
/*!40000 ALTER TABLE `empresa` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `equipo`
--

DROP TABLE IF EXISTS `equipo`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `equipo` (
  `idequipo` int(11) NOT NULL AUTO_INCREMENT,
  `equipo` varchar(150) NOT NULL,
  `tipo_equipo` varchar(150) NOT NULL,
  `marca` varchar(150) NOT NULL,
  `modelo` varchar(150) DEFAULT NULL,
  `numero_serie` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`idequipo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `equipo`
--

LOCK TABLES `equipo` WRITE;
/*!40000 ALTER TABLE `equipo` DISABLE KEYS */;
/*!40000 ALTER TABLE `equipo` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `factura`
--

DROP TABLE IF EXISTS `factura`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `factura` (
  `idfactura` int(11) NOT NULL AUTO_INCREMENT,
  `fecha` varchar(150) DEFAULT NULL,
  `subtotal` float DEFAULT NULL,
  `abono` float DEFAULT NULL,
  `total` float DEFAULT NULL,
  `numero_factura` int(11) DEFAULT NULL,
  `usuario_idusuario` int(11) NOT NULL,
  `orden_de_trabajo_idorden_de_trabajo` int(11) NOT NULL,
  `cotizacion_idcotizacion` int(11) NOT NULL,
  `cuenta_cobro_idcuenta_cobro` int(11) NOT NULL,
  `forma_pago_idforma_pago` int(11) NOT NULL,
  PRIMARY KEY (`idfactura`),
  UNIQUE KEY `numero_factura_UNIQUE` (`numero_factura`),
  KEY `fk_factura_usuario1_idx` (`usuario_idusuario`),
  KEY `fk_factura_orden_de_trabajo1_idx` (`orden_de_trabajo_idorden_de_trabajo`),
  KEY `fk_factura_cotizacion1_idx` (`cotizacion_idcotizacion`),
  KEY `fk_factura_cuenta_cobro1_idx` (`cuenta_cobro_idcuenta_cobro`),
  KEY `fk_factura_forma_pago1_idx` (`forma_pago_idforma_pago`),
  CONSTRAINT `fk_factura_cotizacion1` FOREIGN KEY (`cotizacion_idcotizacion`) REFERENCES `cotizacion` (`idcotizacion`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_factura_cuenta_cobro1` FOREIGN KEY (`cuenta_cobro_idcuenta_cobro`) REFERENCES `cuenta_cobro` (`idcuenta_cobro`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_factura_forma_pago1` FOREIGN KEY (`forma_pago_idforma_pago`) REFERENCES `forma_pago` (`idforma_pago`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_factura_orden_de_trabajo1` FOREIGN KEY (`orden_de_trabajo_idorden_de_trabajo`) REFERENCES `orden_de_trabajo` (`idorden_de_trabajo`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_factura_usuario1` FOREIGN KEY (`usuario_idusuario`) REFERENCES `usuario` (`idusuario`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `factura`
--

LOCK TABLES `factura` WRITE;
/*!40000 ALTER TABLE `factura` DISABLE KEYS */;
/*!40000 ALTER TABLE `factura` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `forma_pago`
--

DROP TABLE IF EXISTS `forma_pago`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `forma_pago` (
  `idforma_pago` int(11) NOT NULL AUTO_INCREMENT,
  `forma_pago` varchar(150) NOT NULL,
  PRIMARY KEY (`idforma_pago`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `forma_pago`
--

LOCK TABLES `forma_pago` WRITE;
/*!40000 ALTER TABLE `forma_pago` DISABLE KEYS */;
/*!40000 ALTER TABLE `forma_pago` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `imagen_equipo`
--

DROP TABLE IF EXISTS `imagen_equipo`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `imagen_equipo` (
  `idimagen_equipo` int(11) NOT NULL AUTO_INCREMENT,
  `imagen` int(11) DEFAULT NULL,
  `fecha_carga` varchar(150) DEFAULT NULL,
  PRIMARY KEY (`idimagen_equipo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `imagen_equipo`
--

LOCK TABLES `imagen_equipo` WRITE;
/*!40000 ALTER TABLE `imagen_equipo` DISABLE KEYS */;
/*!40000 ALTER TABLE `imagen_equipo` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notificacion_whatsapp`
--

DROP TABLE IF EXISTS `notificacion_whatsapp`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `notificacion_whatsapp` (
  `idnotificacion_whatsapp` int(11) NOT NULL AUTO_INCREMENT,
  `fecha_envio` varchar(45) DEFAULT NULL,
  `mensaje` varchar(250) NOT NULL,
  `estado_envio` varchar(45) DEFAULT NULL,
  `orden_de_trabajo_idorden_de_trabajo` int(11) NOT NULL,
  `factura_idfactura` int(11) NOT NULL,
  PRIMARY KEY (`idnotificacion_whatsapp`),
  KEY `fk_notificacion_whatsapp_orden_de_trabajo1_idx` (`orden_de_trabajo_idorden_de_trabajo`),
  KEY `fk_notificacion_whatsapp_factura1_idx` (`factura_idfactura`),
  CONSTRAINT `fk_notificacion_whatsapp_factura1` FOREIGN KEY (`factura_idfactura`) REFERENCES `factura` (`idfactura`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_notificacion_whatsapp_orden_de_trabajo1` FOREIGN KEY (`orden_de_trabajo_idorden_de_trabajo`) REFERENCES `orden_de_trabajo` (`idorden_de_trabajo`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notificacion_whatsapp`
--

LOCK TABLES `notificacion_whatsapp` WRITE;
/*!40000 ALTER TABLE `notificacion_whatsapp` DISABLE KEYS */;
/*!40000 ALTER TABLE `notificacion_whatsapp` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orden_de_trabajo`
--

DROP TABLE IF EXISTS `orden_de_trabajo`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `orden_de_trabajo` (
  `idorden_de_trabajo` int(11) NOT NULL AUTO_INCREMENT,
  `orden` int(11) NOT NULL,
  `fecha` varchar(150) DEFAULT NULL,
  `sintoma_reportado` varchar(150) DEFAULT NULL,
  `diagnostico_preliminar` varchar(150) DEFAULT NULL,
  `observaciones` varchar(150) DEFAULT NULL,
  `estado_operativo` varchar(150) DEFAULT NULL,
  `subtotal` float DEFAULT NULL,
  `abono` float DEFAULT NULL,
  `total` float DEFAULT NULL,
  `cliente_idcliente` int(11) NOT NULL,
  `usuario_idusuario` int(11) NOT NULL,
  `empresa_idempresa` int(11) NOT NULL,
  `equipo_idequipo` int(11) NOT NULL,
  `imagen_equipo_idimagen_equipo` int(11) NOT NULL,
  PRIMARY KEY (`idorden_de_trabajo`),
  UNIQUE KEY `orden_UNIQUE` (`orden`),
  KEY `fk_orden_de_trabajo_cliente_idx` (`cliente_idcliente`),
  KEY `fk_orden_de_trabajo_usuario1_idx` (`usuario_idusuario`),
  KEY `fk_orden_de_trabajo_empresa1_idx` (`empresa_idempresa`),
  KEY `fk_orden_de_trabajo_equipo1_idx` (`equipo_idequipo`),
  KEY `fk_orden_de_trabajo_imagen_equipo1_idx` (`imagen_equipo_idimagen_equipo`),
  CONSTRAINT `fk_orden_de_trabajo_cliente` FOREIGN KEY (`cliente_idcliente`) REFERENCES `cliente` (`idcliente`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_orden_de_trabajo_empresa1` FOREIGN KEY (`empresa_idempresa`) REFERENCES `empresa` (`idempresa`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_orden_de_trabajo_equipo1` FOREIGN KEY (`equipo_idequipo`) REFERENCES `equipo` (`idequipo`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_orden_de_trabajo_imagen_equipo1` FOREIGN KEY (`imagen_equipo_idimagen_equipo`) REFERENCES `imagen_equipo` (`idimagen_equipo`) ON DELETE NO ACTION ON UPDATE NO ACTION,
  CONSTRAINT `fk_orden_de_trabajo_usuario1` FOREIGN KEY (`usuario_idusuario`) REFERENCES `usuario` (`idusuario`) ON DELETE NO ACTION ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orden_de_trabajo`
--

LOCK TABLES `orden_de_trabajo` WRITE;
/*!40000 ALTER TABLE `orden_de_trabajo` DISABLE KEYS */;
/*!40000 ALTER TABLE `orden_de_trabajo` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `usuario`
--

DROP TABLE IF EXISTS `usuario`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `usuario` (
  `idusuario` int(11) NOT NULL AUTO_INCREMENT,
  `usuario` varchar(150) NOT NULL,
  `contrasena` varchar(150) NOT NULL,
  `rol` varchar(150) DEFAULT NULL,
  `hora_entrada` varchar(150) DEFAULT NULL,
  `correo` varchar(150) DEFAULT NULL,
  PRIMARY KEY (`idusuario`),
  UNIQUE KEY `usuario_UNIQUE` (`usuario`),
  UNIQUE KEY `contrasena_UNIQUE` (`contrasena`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `usuario`
--

LOCK TABLES `usuario` WRITE;
/*!40000 ALTER TABLE `usuario` DISABLE KEYS */;
/*!40000 ALTER TABLE `usuario` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-09-27 11:40:27
