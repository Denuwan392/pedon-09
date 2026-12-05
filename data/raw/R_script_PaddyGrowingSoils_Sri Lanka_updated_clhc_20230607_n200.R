### Unravelling spatial drivers of topsoil total carbon variability in tropical paddy soils of Sri Lanka ---- 
# Authors: Niranjan S Wimalathunga, Senani Karunaratne, Thilakshi Paranavithana
# Date: 20230607 updated 

# Remove all objects from the working environment
rm(list = ls(all=TRUE))

### 1 Libraries ----
library(CAST)
library(caret)
library(raster)
library(rgdal)
library(sp)
library(sf)
library(viridis)
library(virtualspecies)
library(latticeExtra)
library(gridExtra)
library(epiR)
library(dplyr)
library(hydroGOF)
library(ggplot2)
library(randomForest)
library(clhs)

### 2 Load the raster's ----
current.list <- list.files(path="D:/Analyses_200/Environmental_covariates", 
                           pattern =".tif$", full.names=TRUE)
SLstack<-raster::stack(current.list)
# spplot(SLstack)


### 3 Read calibration and validation data set ----
data <- data.frame(read.csv("D:/Analyses_200/Mapping_SC_dataset_20210911_d.csv"))
names(data)
dim(data)
data$Zone <- as.factor(data$Zone)
data$ID <- seq(1:987)

# Prepare calibration and fully independent data set 
data_d2 <- as.factor(data$Zone)
summary(data_d2)

# Calibration data set
data_cal_d <- data[grepl("Cal|cal|Addi|addi",data$Sample_status),]
names(data_cal_d)
dim(data_cal_d)
data_cal_d$Sample_status <- NULL
summary(data_cal_d)

# Fully independent validation data set
data_val <- data[grepl("Val|val",data$Sample_status),]
names(data_val)
dim(data_val)
data_val$Sample_status <- NULL
summary(data_val)



################### New section #####################################################################
# .	Use the calibration dataset (n~800)
# .	Select series of sequence of calibration dataset; e.g. 200, 300, 400, 500, 600, 700, 800, 888
# .	Each set of samples will collect using cLHC 
# .	Use designed based validation sites (n=100) to validate every model 
# .	Calculate the AOA for each model 



head(data_cal_d)
dim(data_cal_d)

# Selection of calibration dataset 
# R codes for n=200 is presented in this script. Similarly analyses were repeated for sequence of calibration data (e.g. 200, 300, 400, 500, 600, 700, 800, 888)

set.seed(10)
res <- clhs(data_cal_d, size = 200, simple = F, progress = TRUE, iter = 10000, use.cpp =F) 
plot(res)

# Check whether we have unique number of samples
length(unique(res$index_samples))

# Selected samples row numbers
selected_clhsc <- res$index_samples

# New calibration dataset
data_cal <- data_cal_d[selected_clhsc,]
dim(data_cal)
head(data_cal)

write.csv(data_cal,'data_cal_200_dataset.csv')
#####################################################################################################



### 4 Fitting a random forest model ---- 
# 10 fold cross validation & mtry optimization (model 1)
# 10 fold cross validation, ff selection & mtry optimization (model 2)

# mtry optimisation
# Variables
names(data_val)
variables<-c("DEM_N", "Slope_d_N", "SAGA_WI_N", "Rainfal_N", "Temp_N", "Temp_Min_N", "Temp_Max_N", "VPD_N", "Modis_N")

# Parameter optimisation (m try)
control <- trainControl(method="cv", number=10,search="grid")                        
tunegrid <- expand.grid(mtry = c(3:9))                                                

# Model fitting
# 4.1 Model 1: 10 fold cross validation & mtry optimization ----
set.seed(10)
indices <- CAST::CreateSpacetimeFolds(data_cal,spacevar = "ID",k=10)

set.seed(10)
model_1 <- train(data_cal[,which(names(data_cal)%in%variables)],
                 data_cal$TC1, method="rf", importance=TRUE, tuneGrid=tunegrid, trControl=trainControl(method="cv",index = indices$index))
print(model_1)

# Calibration model variation for model 1 - get predictions
cal_values_model_1 <- predict(model_1, data_cal)

# Merge calibration prediction to calibration dataset 
cal_values_model_1_d <- cbind(data_cal, cal_values_model_1)

# Regression to calculate the model explained variation - linear regression
reg_1 <- lm(cal_values_model_1 ~ TC1, data=cal_values_model_1_d)
summary(reg_1)

# Prediction for independent data
prediction_LLO <- predict(model_1,data_val)
# plot(data_val$TC1, prediction_LLO, xlim=c(0,15), ylim=c(0,15),main= "Model 1",xlab = "Observed value of soil C (%)", ylab = "Predicted value of soil C (%)")
# abline(0,1, col='red')

# Colour scatter plot by climatic zone
data_val_model_1 <- cbind(data_val, prediction_LLO)
ggplot(data_val_model_1, aes(x = TC1, y = prediction_LLO, color = Zone)) + 
  geom_point()+ geom_abline()+                                # Modify axis labels
  xlab("Observed value of TC (%)") +
  ylab("Predicted value of TC (%)") + xlim(0, 15)+ylim(0, 15)+ theme_bw()
ggsave("Scatterplot_Model1_n200_300dpi.tiff", units="in", width=5, height=4, dpi=300, compression = 'lzw')

# VIP plot
plot(varImp(model_1,scale=FALSE), main="Model 1")
model_1_VIP <- model_1$finalModel$importance
model_1_VIP

# Update the VIP
variable_model_1 <- c('Relief', 'Relief', 'Relief', 'Climate', 'Climate', 'Climate', 'Climate', 'Climate', 'Organism')
var_importance_model_1 <- data.frame(variable =rownames(model_1_VIP),importance=as.vector(model_1_VIP[,2]), variable_model_1)
var_importance_model_1
str(var_importance_model_1)

new_VIP_model_1 <- ggplot(var_importance_model_1, aes(x=reorder(variable, importance), y=importance, color=as.factor(variable_model_1))) + 
  geom_point() +
  geom_segment(aes(x=variable,xend=variable,y=0,yend=importance)) +
  scale_color_discrete(name="Variable Group") +
  ylab("IncNodePurity") +
  xlab("Variable Name") +
  coord_flip() + theme_bw()+xlab("Variables") +
  ylab("Importance") 
new_VIP_model_1
new_VIP_model_1 + theme(legend.position = "none") 
ggsave("New_VIPplot_Model1_n200_300dpi.tiff", units="in", width=4, height=3, dpi=300, compression = 'lzw')


# Model quality assessment 
val_stat_model_1 <- gof(data_val$TC1, prediction_LLO)
val_stat_model_1
val_lccc_model_1 <- epiR::epi.ccc(data_val$TC1, prediction_LLO)$rho.c
val_lccc_model_1 


# 4.2 Model 2: 10 fold cross validation, ff selection & mtry optimization  ----
set.seed(10)
model_2 <- ffs(data_cal[,variables],data_cal$TC1,metric="RMSE",
               method="rf", tuneGrid=tunegrid,
               verbose=FALSE, trControl=trainControl(method="cv",index = indices$index))
print(model_2)

# Calibration model variation for model 2 - get predictions
cal_values_model_2 <- predict(model_2, data_cal)

# Merge calibration prediction to calibration dataset 
cal_values_model_2_d <- cbind(data_cal, cal_values_model_2)

# regression to calculate the model explained variation - linear regression
reg_2 <- lm(cal_values_model_2 ~ TC1, data=cal_values_model_2_d)
summary(reg_2)

# VIP plot
plot(varImp(model_2,scale=FALSE), main='Model 2')
model_2_VIP <- model_2$finalModel$importance
model_2_VIP

# Update the VIP  
variable_model_2 <- c('Climate', 'Climate','Relief', 'Climate', 'Climate')
var_importance_model_2 <- data.frame(variable =rownames(model_2_VIP),importance=as.vector(model_2_VIP[,1]), variable_model_2)
var_importance_model_2
str(var_importance_model_2)

new_VIP_model_2 <- ggplot(var_importance_model_2, aes(x=reorder(variable, importance), y=importance, color=as.factor(variable_model_2))) + 
  geom_point()+
  geom_segment(aes(x=variable,xend=variable,y=0,yend=importance)) +
  scale_color_discrete(name="Variable Group")+
  ylab("IncNodePurity") +
  xlab("Variable Name") +
  coord_flip() + theme_bw()+xlab("Variables") +
  ylab("Importance")
new_VIP_model_2
new_VIP_model_2 + theme(legend.position = "none") 
ggsave("New_VIPplot_Model2_n200_300dpi.tiff", units="in", width=4, height=3, dpi=300, compression = 'lzw')

# Prediction for independent data
prediction_ffs <- predict(model_2,data_val)
# plot(data_val$TC1, prediction_ffs, xlim=c(0,15), ylim=c(0,15),main= "Model 2",xlab = "Obseved value of soil C (%)", ylab = "Predicted value of soil C (%)")
# abline(0,1, col='red')

# Colour Scatter plot by climatic zone
data_val_model_2 <- cbind(data_val, prediction_ffs)
ggplot(data_val_model_2, aes(x = TC1, y = prediction_ffs, color = Zone)) + 
  geom_point()+xlab("Observed value of TC (%)") +
  ylab("Predicted value of TC (%)") + xlim(0, 15)+ylim(0, 15)+ theme_bw()+geom_abline()
ggsave("Scatterplot_Model2_n200_300dpi.tiff", units="in", width=5, height=4, dpi=300, compression = 'lzw')

# Model quality assessment 
val_stat_model_2 <- gof(data_val$TC1, prediction_ffs)
val_stat_model_2
val_lccc_model_2 <- epiR::epi.ccc(data_val$TC1, prediction_ffs)$rho.c
val_lccc_model_2


### 5 Prediction across the landscape ----
# 5.1 Model 1
prediction_model_1 <- predict(SLstack,model_1)
writeRaster(prediction_model_1, 'prediction_model_1_n200.tiff', overwrite=TRUE)
spplot(prediction_model_1)
hist(prediction_model_1)

# 5.2 Model 2
prediction_model_2 <- predict(SLstack,model_2)
writeRaster(prediction_model_2, 'prediction_model_2_n200.tiff',overwrite=TRUE)
spplot(prediction_model_2)
hist(prediction_model_2)

### 6 Area of Applicability -----
# 6.1 For model 1
AOA_model_1 <- aoa(SLstack,model_1)
plot(AOA_model_1$DI)
plot(AOA_model_1$AOA)
writeRaster(AOA_model_1$DI, 'DI_model_1.tiff_n200', overwrite=TRUE)
writeRaster(AOA_model_1$AOA, 'AOA_model_1_n200new.tiff',overwrite=TRUE)

# 6.2 For model 2
AOA_model_2 <- aoa(SLstack,model_2)
plot(AOA_model_2$DI)
plot(AOA_model_2$AOA)
writeRaster(AOA_model_2$DI, 'DI_model_2_n200.tiff',overwrite=TRUE)
writeRaster(AOA_model_2$AOA, 'AOA_model_2_n200.tiff', overwrite=TRUE)

### 7 Prediction uncertainty assessment ---- 
# 7.1 For model 1
set.seed(10)

# Number of bootstraps
s <- 100

# Store the results for raster predictions
model_1_pred_raster <- raster::stack()

# Bootstrapping
for(i in 1:s) {
  
  # Sampling
  model_1_selected_rows <- sample(nrow(data_cal), nrow(data_cal), replace = TRUE)
  
  # RF model for selected row with sampling with replacement
  model_1_rf_boot <- randomForest(TC1 ~ DEM_N + Slope_d_N + SAGA_WI_N + Rainfal_N + Temp_N + Temp_Min_N + Temp_Max_N + VPD_N + Modis_N, data_cal[model_1_selected_rows,],importance = TRUE)
  
  # Prediction to stacked raster grid
  model_1_pred_raster <- stack(model_1_pred_raster,raster::predict(SLstack, model_1_rf_boot))
}

# Mean of the predicted raster's
model_1_boot_mean  <- raster::calc(model_1_pred_raster, mean)
plot(model_1_boot_mean)

# Upper and lower quantile of the predicted rasters
model_1_pred_interval_5_95 <- raster::calc(model_1_pred_raster, function(x) {quantile(x,probs = c(0.05, 0.95),na.rm = TRUE)})
names(model_1_pred_interval_5_95) <- c("lower", "upper")
plot(model_1_pred_interval_5_95)

# Prediction interval
model_1_interval_95_5 <- model_1_pred_interval_5_95[[2]] - model_1_pred_interval_5_95[[1]]
plot(model_1_interval_95_5)

## Save rasters
# writeRaster(model_1_pred_interval_5_95[[1]],"model_1_pred_interval_5_n200", format="GTiff", overwrite=TRUE)
# writeRaster(model_1_pred_interval_5_95[[2]],"model_1_pred_interval_95_n200", format="GTiff", overwrite=TRUE)
writeRaster(model_1_interval_95_5,"model_1_interval_95_5_n200", format="GTiff", overwrite=TRUE)


# 7.2 For model 2
set.seed(10)

# Number of bootstraps
s <- 100

# Store the results for raster predictions
model_2_pred_raster <- raster::stack()

# Bootstrapping
for(i in 1:s) {
  
  # Sampling
  model_2_selected_rows <- sample(nrow(data_cal), nrow(data_cal), replace = TRUE)
  
  # RF model for selected row with sampling with replacement
  model_2_rf_boot <- randomForest(TC1 ~ Rainfal_N + Temp_Max_N + Temp_N + Temp_Min_N + VPD_N + Slope_d_N, data_cal[model_2_selected_rows,],importance = TRUE)

  # Prediction to stacked raster grid
  model_2_pred_raster <- stack(model_2_pred_raster,raster::predict(SLstack, model_2_rf_boot))
}

# Mean of the predicted rasters
model_2_boot_mean  <- raster::calc(model_2_pred_raster, mean)
plot(model_2_boot_mean)

# Upper and lower quantile of the predicted rasters
model_2_pred_interval_5_95 <- raster::calc(model_2_pred_raster, function(x) {quantile(x,probs = c(0.05, 0.95),na.rm = TRUE)})
names(model_2_pred_interval_5_95) <- c("lower", "upper")
plot(model_2_pred_interval_5_95)

# Prediction interval
model_2_interval_95_5 <- model_2_pred_interval_5_95[[2]] - model_2_pred_interval_5_95[[1]]
plot(model_2_interval_95_5)

# Save rasters
# writeRaster(model_2_pred_interval_5_95[[1]],"model_2_pred_interval_5_n200", format="GTiff", overwrite=TRUE)
# writeRaster(model_2_pred_interval_5_95[[2]],"model_2_pred_interval_95_n200", format="GTiff", overwrite=TRUE)
writeRaster(model_2_interval_95_5,"model_2_interval_95_5_n200", format="GTiff", overwrite=TRUE)

